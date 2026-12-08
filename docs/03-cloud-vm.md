**Approach:** I limited SSH to my own IP and disabled password login. The NSG rule means only my address can reach port 22, and key-only auth means that even if something else reached it, they would still need my private key. I gave AI the specs of the VM I wanted to create: the VM size, image, the NSG rules to set and what the cloud-init should install. A static IP keeps the address stable across restarts. The NSG filters traffic at the Azure network edge, before it reaches the VM. `ufw` runs on the VM itself, so it still protects the OS if the NSG is misconfigured. The region is `indiasouthcentral` because it was the cheapest of the regions I'm allowed to use. `Standard_D2as_v4` is the VM size because it's the cheapest of the VMs allowed for my subscription, plus it's still able to do the work needed.

**Challenges:** I first tried `eastus` but hit a quota limit, and my subscription is restricted to certain regions, so I used `indiasouthcentral`, the cheapest one I could deploy to. My first choice of size, `Standard_D2als_v7`, also hit a quota limit, so I used `Standard_D2as_v4`.

**AI usage:** Generated the cloud-init script and the `az` commands. I then changed the VM size, image and region.

**Time spent:** 50 min

# Create resource group

```powershell
az group create -n $RG -l $LOC
```

# Static public IP

Standard SKU public IPs are always static and closed by default.

```powershell
az network public-ip create -g $RG -n pip-web --sku Standard --allocation-method Static
```

# Network security group and rules

```powershell
az network nsg create -g $RG -n nsg-web

az network nsg rule create -g $RG --nsg-name nsg-web -n allow-ssh-myip `
  --priority 100 --direction Inbound --access Allow --protocol Tcp `
  --destination-port-ranges 22 --source-address-prefixes "$MYIP/32"

az network nsg rule create -g $RG --nsg-name nsg-web -n allow-http `
  --priority 110 --direction Inbound --access Allow --protocol Tcp `
  --destination-port-ranges 80 --source-address-prefixes "*"

az network nsg rule create -g $RG --nsg-name nsg-web -n allow-https `
  --priority 120 --direction Inbound --access Allow --protocol Tcp `
  --destination-port-ranges 443 --source-address-prefixes "*"
```

# Create VM

```powershell
az vm create -g $RG -n vm-web `
  --image Ubuntu2404 --size Standard_D2as_v4 `
  --admin-username azureuser `
  --authentication-type ssh --ssh-key-values "$HOME\.ssh\azure_devops.pub" `
  --public-ip-address pip-web --nsg nsg-web `
  --custom-data cloud\cloud-init.yaml
```

# The resources exist

```powershell
az resource list -g $RG -o table
```

```text
Name                                              ResourceGroup      Location           Type                                      Status
------------------------------------------------  -----------------  -----------------  ----------------------------------------  ---------
pip-web                                           devops-assessment  indiasouthcentral  Microsoft.Network/publicIPAddresses       Succeeded
nsg-web                                           devops-assessment  indiasouthcentral  Microsoft.Network/networkSecurityGroups   Succeeded
vm-webVNET                                        devops-assessment  indiasouthcentral  Microsoft.Network/virtualNetworks         Succeeded
vm-webVMNic                                       devops-assessment  indiasouthcentral  Microsoft.Network/networkInterfaces       Succeeded
vm-web                                            devops-assessment  indiasouthcentral  Microsoft.Compute/virtualMachines         Succeeded
vm-web_OsDisk_1_91abef7163c6450dbb3ec89f42f5315a  DEVOPS-ASSESSMENT  indiasouthcentral  Microsoft.Compute/disks                   Succeeded
```

# VM size, image, region, and that password auth is off

```powershell
az vm show -g $RG -n vm-web --query "{size:hardwareProfile.vmSize, location:location, os:storageProfile.imageReference.offer, disablePasswordAuthentication:osProfile.linuxConfiguration.disablePasswordAuthentication}" -o json
```

```json
{
  "disablePasswordAuthentication": true,
  "location": "indiasouthcentral",
  "os": "ubuntu-24_04-lts",
  "size": "Standard_D2as_v4"
}
```

# Static IP

```powershell
az network public-ip show -g $RG -n pip-web --query "{ip:ipAddress, allocation:publicIPAllocationMethod, sku:sku.name}" -o json
```

```json
{
  "allocation": "Static",
  "ip": "172.198.78.249",
  "sku": "Standard"
}
```

# Firewall rules

```powershell
az network nsg rule list -g $RG --nsg-name nsg-web -o table
```

```text
Name            ResourceGroup      Priority  SourcePortRanges  SourceAddressPrefixes  SourceASG  Access  Protocol  Direction  DestinationPortRanges  DestinationAddressPrefixes  DestinationASG
--------------  -----------------  --------  ----------------  ---------------------  ---------  ------  --------  ---------  ---------------------  --------------------------  --------------
allow-ssh-myip  devops-assessment  100       *                 <my-ip>/32             None       Allow   TCP       Inbound    22                     *                           None
allow-http      devops-assessment  110       *                 *                      None       Allow   Tcp       Inbound    80                     *                           None
allow-https     devops-assessment  120       *                 *                      None       Allow   Tcp       Inbound    443                    *                           None
```

_Note: I removed the `allow-https` (443) rule later because nothing listens on 443._

# Successful SSH

```powershell
ssh -i ...\<privatekey> azureuser@172.198.78.249
```

```text
Last login: Sun Dec 6 06:00:45 2026 from <my-ip>
azureuser@vm-web:~$
```

_The checks below were captured on 6 Dec, right after deployment._

# On the VM

```bash
cloud-init status --wait
```

```text
status: done
```

```bash
sudo systemctl status nginx
```

```text
● nginx.service - A high performance web server and a reverse proxy server
     Loaded: loaded (/usr/lib/systemd/system/nginx.service; enabled; preset: enabled)
     Active: active (running) since Sun 2026-12-06 06:08:19 UTC; 24min ago
       Docs: man:nginx(8)
   Main PID: 2086 (nginx)
      Tasks: 3 (limit: 8422)
     Memory: 2.5M (peak: 5.2M)
        CPU: 29ms
     CGroup: /system.slice/nginx.service
             ├─2086 "nginx: master process /usr/sbin/nginx -g daemon on; master_process on;"
             ├─2089 "nginx: worker process"
             └─2090 "nginx: worker process"

Dec 06 06:08:19 vm-web systemd[1]: Starting nginx.service - A high performance web server and a reverse proxy server...
Dec 06 06:08:19 vm-web systemd[1]: Started nginx.service - A high performance web server and a reverse proxy server.
```

```bash
cat /etc/os-release | head -3
```

```text
PRETTY_NAME="Ubuntu 24.04.5 LTS"
NAME="Ubuntu"
VERSION_ID="24.04"
```

```bash
sudo ufw status verbose
```

```text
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

```bash
sudo ss -tlnp
```

```text
State   Recv-Q  Send-Q  Local Address:Port   Peer Address:Port  Process
LISTEN  0       4096    0.0.0.0:22           0.0.0.0:*          users:(("sshd",pid=2501,fd=3),("systemd",pid=1,fd=94))
LISTEN  0       511     0.0.0.0:80           0.0.0.0:*          users:(("nginx",pid=2090,fd=5),("nginx",pid=2089,fd=5),("nginx",pid=2086,fd=5))
LISTEN  0       4096    127.0.0.54:53        0.0.0.0:*          users:(("systemd-resolve",pid=520,fd=17))
LISTEN  0       4096    127.0.0.53%lo:53     0.0.0.0:*          users:(("systemd-resolve",pid=520,fd=15))
LISTEN  0       4096    [::]:22              [::]:*             users:(("sshd",pid=2501,fd=4),("systemd",pid=1,fd=119))
LISTEN  0       511     [::]:80              [::]:*             users:(("nginx",pid=2090,fd=6),("nginx",pid=2089,fd=6),("nginx",pid=2086,fd=6))
```

```bash
curl -I localhost
```

```text
HTTP/1.1 200 OK
Server: nginx/1.24.0 (Ubuntu)
Date: Sun, 06 Dec 2026 06:33:45 GMT
Content-Type: text/html
Content-Length: 347
Last-Modified: Sun, 06 Dec 2026 06:07:57 GMT
Connection: keep-alive
ETag: "6b14fbbd-15b"
Accept-Ranges: bytes
```

# Prove that the firewall works

Port 80 is the control test that proves the VM is reachable.

```powershell
Test-NetConnection $IP -Port 80
```

```text
ComputerName     : 172.198.78.249
RemoteAddress    : 172.198.78.249
RemotePort       : 80
InterfaceAlias   : Wi-Fi
SourceAddress    : <my-ip>
TcpTestSucceeded : True
```

Port 5432 isn't in the NSG rules, so it is denied and the connection times out.

```powershell
Test-NetConnection $IP -Port 5432
```

```text
WARNING: TCP connect to (172.198.78.249 : 5432) failed
WARNING: Ping to 172.198.78.249 failed with status: TimedOut

ComputerName           : 172.198.78.249
RemoteAddress          : 172.198.78.249
RemotePort             : 5432
InterfaceAlias         : Wi-Fi
SourceAddress          : <my-ip>
PingSucceeded          : False
PingReplyDetails (RTT) : 0 ms
TcpTestSucceeded       : False
```

# Customised landing page served by Nginx (via cloud-init)

```powershell
curl.exe http://172.198.78.249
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
