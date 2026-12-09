# Bonus: Linux virtualization with KVM

**Approach:** I chose the laptop to keep the bonus work completely separate from the live Azure deployment. Windows runs WSL2, and KVM runs the guest inside that. I started by first checking `/dev/kvm` existed and systemd was running, then installed QEMU and libvirt and confirmed the default NAT network was active. The `ubuntu` user has a dedicated SSH key with password login off, and the guest sits on a private NAT network that nothing outside the laptop can reach. I chose 1 vCPU and 1 GB RAM to keep the VM light and leave resources for my laptop.

**Challenges:** I didn't have the Ubuntu 24.04 distro downloaded on my laptop, so I installed it with the `wsl --install` command and created the user account.

**AI usage:** AI drafted most of the commands for me.

**Time spent:** 1 hr 4 min

## 1. VM setup

KVM is available on the host (hardware virtualization exposed to WSL2):

```bash
ls -l /dev/kvm
```

```text
crw-rw---- 1 root kvm 10, 232 Dec  9 11:18 /dev/kvm
```

KVM kernel modules are loaded:

```bash
lsmod | grep kvm
```

```text
kvm_intel             368640  3
kvm                  1003520  2 kvm_intel
irqbypass              16384  1 kvm
```

libvirt's default NAT network is active:

```bash
sudo virsh net-list --all
```

```text
 Name      State    Autostart   Persistent
--------------------------------------------
 default   active   yes         yes
```

Base image integrity is verified against Canonical's published checksum (run in `/var/lib/libvirt/images`):

```bash
sha256sum -c SHA256SUMS --ignore-missing
```

```text
noble-server-cloudimg-amd64.img: OK
```

Cloud-init configuration (`user-data` and `meta-data`), packed into a seed ISO with
`sudo cloud-localds /var/lib/libvirt/images/seed.iso user-data meta-data`:

`user-data`:

```yaml
#cloud-config
hostname: kvm-guest1
users:
  - name: ubuntu
    sudo: ALL=(ALL) NOPASSWD:ALL
    shell: /bin/bash
    lock_passwd: true
    ssh_authorized_keys:
      - ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKDmYan8zaqPO0QSluB5irzCJV/vigyt1C48tEcePGol kvm-guest1
ssh_pwauth: false
```

`meta-data`:

```yaml
instance-id: kvm-guest1
local-hostname: kvm-guest1
```

Command used to create the VM:

```bash
sudo virt-install \
  --name kvm-guest1 \
  --memory 1024,maxmemory=2048 --vcpus 1 \
  --disk path=/var/lib/libvirt/images/kvm-guest1.qcow2,format=qcow2,bus=virtio \
  --disk path=/var/lib/libvirt/images/seed.iso,device=cdrom \
  --os-variant ubuntu24.04 \
  --network network=default,model=virtio \
  --import --graphics none --noautoconsole
```

```text
WARNING  Requested memory 1024 MiB is less than the recommended 3072 MiB for OS ubuntu24.04

Starting install...
Creating domain...
Domain creation completed.
```

The VM is running:

```bash
sudo virsh list --all
```

```text
 Id   Name         State
----------------------------
 1    kvm-guest1   running
```

## 2. SSH access

The guest got an address from libvirt's NAT network:

```bash
sudo virsh domifaddr kvm-guest1
```

```text
 Name       MAC address          Protocol     Address
-------------------------------------------------------------------------------
 vnet0      52:54:00:82:d9:1d    ipv4         192.168.122.17/24
```

Key-based SSH login to the guest:

```bash
ssh -i ~/.ssh/kvm_guest ubuntu@192.168.122.17
```

```text
ubuntu@kvm-guest1:~$
```

cloud-init finished applying `user-data` on first boot (on the guest):

```bash
cloud-init status --wait
```

```text
status: done
```

Password login is disabled, only the key works (on the guest):

```bash
sudo sshd -T | grep -i passwordauthentication
```

```text
passwordauthentication no
```

## 3. Resource allocation

What the guest sees: 1 vCPU, ~1 GB RAM, 10 GB virtual disk (on the guest):

```bash
nproc
free -m
df -h /
```

```text
1
               total        used        free      shared  buff/cache   available
Mem:             943         308         458           1         325         635
Swap:              0           0           0
Filesystem      Size  Used Avail Use% Mounted on
/dev/vda1       8.7G  1.7G  7.1G  19% /
```

What the hypervisor assigned (on the host):

```bash
sudo virsh dominfo kvm-guest1
```

```text
Name:           kvm-guest1
State:          running
CPU(s):         1
Max memory:     2097152 KiB
Used memory:    1048576 KiB
```

I chose 1 vCPU and 1 GB RAM to keep the VM light and leave resources for my laptop.
`virt-install` warned that 1024 MiB is below Ubuntu 24.04's recommended 3072 MiB, but the guest boots and runs fine.

## 4. Virtualization features

The guest knows it is running on KVM (on the guest):

```bash
systemd-detect-virt
lscpu | grep -i "hypervisor vendor"
```

```text
kvm
Hypervisor vendor:                       KVM
```

virtio paravirtualized devices (network, console, block, memory balloon, RNG) (on the guest):

```bash
lspci | grep -i virtio
```

```text
01:00.0 Ethernet controller: Red Hat, Inc. Virtio 1.0 network device (rev 01)
03:00.0 Communication controller: Red Hat, Inc. Virtio 1.0 console (rev 01)
04:00.0 SCSI storage controller: Red Hat, Inc. Virtio 1.0 block device (rev 01)
05:00.0 Unclassified device [00ff]: Red Hat, Inc. Virtio 1.0 memory balloon (rev 01)
06:00.0 Unclassified device [00ff]: Red Hat, Inc. Virtio 1.0 RNG (rev 01)
```

Thin-provisioned qcow2 disk on a read-only base image. `-U` lets `qemu-img` read the file while the VM is running:

```bash
sudo qemu-img info -U /var/lib/libvirt/images/kvm-guest1.qcow2
```

```text
image: /var/lib/libvirt/images/kvm-guest1.qcow2
file format: qcow2
virtual size: 10 GiB (10737418240 bytes)
disk size: 55.8 MiB
backing file: noble-server-cloudimg-amd64.img (actual path: /var/lib/libvirt/images/noble-server-cloudimg-amd64.img)
```

Disks attached to the guest: virtio disk plus the cloud-init seed ISO:

```bash
sudo virsh domblklist kvm-guest1
```

```text
 Target   Source
----------------------------------------------------
 vda      /var/lib/libvirt/images/kvm-guest1.qcow2
 sda      /var/lib/libvirt/images/seed.iso
```

Autostart is enabled so the guest returns with libvirt:

```bash
sudo virsh autostart kvm-guest1
sudo virsh dominfo kvm-guest1 | grep -i autostart
```

```text
Domain 'kvm-guest1' marked as autostarted
Autostart:      enable
```

Live memory change through the balloon driver, no reboot (the guest showed 943 MB total before):

```bash
sudo virsh dominfo kvm-guest1 | grep -i memory
```

```text
Max memory:     2097152 KiB
Used memory:    1048576 KiB
```

```bash
sudo virsh setmem kvm-guest1 1536M --live
sudo virsh dominfo kvm-guest1 | grep -i memory
```

```text
Max memory:     2097152 KiB
Used memory:    1572864 KiB
```

```bash
ssh -i ~/.ssh/kvm_guest ubuntu@192.168.122.17 "free -m"
```

```text
               total        used        free      shared  buff/cache   available
Mem:            1455         311         967           1         325        1144
```