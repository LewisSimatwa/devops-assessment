**Approach:** Separate resource group for this task. Reused the cloud-init file from Task 3. State is stored locally. For a team I'd use a remote backend (an Azure Blob container) for shared state and locking.

**Challenges:** Quota limits for the VMs, so I had to deallocate the VM I had made in Task 3.

**AI usage:** Drafted the boilerplate. I then changed things like the VM size, VM image, prefix, address space and SSH key path.

**Time spent:** 40 min

# Valid IaC configuration

```powershell
terraform validate
```

```text
Success! The configuration is valid.
```

# Terraform plan

The whole output is in `plan.txt` in the `terraform` folder.

```powershell
terraform plan -out tfplan
```

```text
Plan: 8 to add, 0 to change, 0 to destroy.
```

# Terraform apply

```powershell
terraform apply tfplan
```

```text
Apply complete! Resources: 8 added, 0 changed, 0 destroyed.

Outputs:

public_ip = "172.198.59.188"
ssh_command = "ssh -i C:.../<sshkey> azureuser@172.198.59.188"
```

# SSH working

```powershell
ssh -i C:.../<sshkey> azureuser@172.198.59.188
```

```text
The authenticity of host '172.198.59.188 (172.198.59.188)' can't be established.
ED25519 key fingerprint is SHA256:HmXPSZ2JU4QPm32Qc1vAOeTu5qaoCwYwvfwFnJMIn0k.
This key is not known by any other names.
Are you sure you want to continue connecting (yes/no/[fingerprint])? yes
Warning: Permanently added '172.198.59.188' (ED25519) to the list of known hosts.
Welcome to Ubuntu 24.04.5 LTS (GNU/Linux 7.0.0-1020-azure x86_64)

 * Documentation:  https://help.ubuntu.com
 * Management:     https://landscape.canonical.com
 * Support:        https://ubuntu.com/pro

 System information as of Sun Dec  6 19:50:14 UTC 2026

  System load:  0.14               Processes:             135
  Usage of /:   7.4% of 28.02GB    Users logged in:       0
  Memory usage: 4%                 IPv4 address for eth0: 10.10.1.4
  Swap usage:   0%

Expanded Security Maintenance for Applications is not enabled.

5 updates can be applied immediately.
1 of these updates is a standard security update.
To see these additional updates run: apt list --upgradable

Enable ESM Apps to receive additional future security updates.
See https://ubuntu.com/esm or run: sudo pro status

The programs included with the Ubuntu system are free software;
the exact distribution terms for each program are described in the
individual files in /usr/share/doc/*/copyright.

Ubuntu comes with ABSOLUTELY NO WARRANTY, to the extent permitted by
applicable law.

To run a command as administrator (user "root"), use "sudo <command>".
See "man sudo_root" for details.
```

On the VM:

```bash
cloud-init status --wait
sudo ufw status verbose
```

```text
status: done
Status: active
Logging: on (low)
Default: deny (incoming), allow (outgoing), disabled (routed)
New profiles: skip

To                         Action      From
--                         ------      ----
22/tcp (OpenSSH)           ALLOW IN    Anywhere
80/tcp (Nginx HTTP)        ALLOW IN    Anywhere
443/tcp (Nginx HTTPS)      ALLOW IN    Anywhere
22/tcp (OpenSSH (v6))      ALLOW IN    Anywhere (v6)
80/tcp (Nginx HTTP (v6))   ALLOW IN    Anywhere (v6)
443/tcp (Nginx HTTPS (v6)) ALLOW IN    Anywhere (v6)
```

_Note: nothing listens on 443. I later removed the 443 rule from the Task 3 NSG (see `ai-reflection.md`)._

# Dependencies and relationships

```powershell
terraform state list
```

```text
azurerm_linux_virtual_machine.vm
azurerm_network_interface.nic
azurerm_network_interface_security_group_association.nic_nsg
azurerm_network_security_group.nsg
azurerm_public_ip.pip
azurerm_resource_group.rg
azurerm_subnet.web
azurerm_virtual_network.vnet
```

# Evidence that cloud-init was reused and is working

```powershell
curl.exe http://172.198.59.188
```

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>DevOps Assessment</title>
    <style>
      body {
        font-family: sans-serif;
        max-width: 640px;
        margin: 4rem auto;
      }
      h1 {
        color: #5b2d82;
      }
    </style>
  </head>
  <body>
    <h1>Hello from Azure</h1>
    <p>Provisioned with cloud-init on Ubuntu, served by Nginx.</p>
  </body>
</html>
```

# Terraform destroy works

```powershell
terraform destroy
```

```text
Destroy complete! Resources: 8 destroyed.
```
