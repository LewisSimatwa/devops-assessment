#!/bin/bash
# Recreates the KVM guest from the bonus task.
# Run on the host (Ubuntu under WSL2), from the folder holding user-data and meta-data.
set -euo pipefail

IMG_DIR=/var/lib/libvirt/images
BASE=noble-server-cloudimg-amd64.img
VM=kvm-guest1

# Refuse to run if the guest already exists, so a re-run can't overwrite its disk
if sudo virsh dominfo "$VM" >/dev/null 2>&1; then
  echo "$VM already exists, nothing to do" >&2
  exit 1
fi

# 1. Download the Ubuntu 24.04 cloud image and verify it against Canonical's checksums
sudo wget -nc -P "$IMG_DIR" "https://cloud-images.ubuntu.com/noble/current/$BASE"
sudo wget -N  -P "$IMG_DIR" "https://cloud-images.ubuntu.com/noble/current/SHA256SUMS"
(cd "$IMG_DIR" && sha256sum -c SHA256SUMS --ignore-missing)

# 2. Thin 10 GB disk layered on the read-only base image
sudo qemu-img create -f qcow2 -F qcow2 -b "$IMG_DIR/$BASE" "$IMG_DIR/$VM.qcow2" 10G

# 3. Cloud-init seed ISO (user-data and meta-data must be in this folder)
sudo cloud-localds "$IMG_DIR/seed.iso" user-data meta-data

# 4. Create and start the guest: 1 vCPU, 1 GB RAM (balloon up to 2 GB), virtio disk and NIC
sudo virt-install \
  --name "$VM" \
  --memory 1024,maxmemory=2048 --vcpus 1 \
  --disk path="$IMG_DIR/$VM.qcow2",format=qcow2,bus=virtio \
  --disk path="$IMG_DIR/seed.iso",device=cdrom \
  --os-variant ubuntu24.04 \
  --network network=default,model=virtio \
  --import --graphics none --noautoconsole

# 5. Start the guest automatically with libvirt
sudo virsh autostart "$VM"