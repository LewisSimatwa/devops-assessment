Approach: I gave AI the specs of the vm i wanted to create like the vm size, image, the nsg rules to set and what the cloud-init should install.
Challenges faced: Had quota limits in eastus to provision a vm so I had to go with indiasouthcentral
AI usage: Generate the cloud-init script and the az commands.
Time spent: 30 minutes

# create the VM

az vm create -g $RG -n vm-web `
  --image Ubuntu2404 --size Standard_D2as_v4 `
  --admin-username azureuser `
  --authentication-type ssh --ssh-key-values "$HOME\.ssh\azure_devops.pub" `  
--custom-data cloud\cloud-init.yaml
Evidence:
PS> az resource list -g $RG -o table  
Name ResourceGroup Location Type Status

---

pip-web devops-assessment indiasouthcentral Microsoft.Network/publicIPAddresses Succeeded
nsg-web devops-assessment indiasouthcentral Microsoft.Network/networkSecurityGroups Succeeded
vm-webVNET devops-assessment indiasouthcentral Microsoft.Network/virtualNetworks Succeeded
vm-webVMNic devops-assessment indiasouthcentral Microsoft.Network/networkInterfaces Succeeded
vm-web devops-assessment indiasouthcentral Microsoft.Compute/virtualMachines Succeeded
vm-web_OsDisk_1_91abef7163c6450dbb3ec89f42f5315a DEVOPS-ASSESSMENT indiasouthcentral Microsoft.Compute/disks Succeeded
PS> az vm show -g $RG -n vm-web --query "{size:hardwareProfile.vmSize, location:location, os:storageProfile.imageReference.offer, disablePasswordAuthentication:osProfile.linuxConfiguration.disablePasswordAuthentication}" -o json
{
"disablePasswordAuthentication": true,
"location": "indiasouthcentral",
"os": "ubuntu-24_04-lts",
"size": "Standard_D2as_v4"
}
PS> az network nsg rule list -g $RG --nsg-name nsg-web -o table  
Name ResourceGroup Priority SourcePortRanges SourceAddressPrefixes SourceASG Access Protocol Direction DestinationPortRanges DestinationAddressPrefixes DestinationASG

---

allow-ssh-myip devops-assessment 100 _ <my-ip>/32 None Allow Tcp Inbound 22 _ None
allow-http devops-assessment 110 \* _ None Allow Tcp Inbound 80 _ None
allow-https devops-assessment 120 \* _ None Allow Tcp Inbound 443 _ None
PS> az network public-ip show -g $RG -n pip-web --query "{ip:ipAddress, allocation:publicIPAllocationMethod, sku:sku.name}" -o json  
{
"allocation": "Static",
"ip": "172.198.78.249",
"sku": "Standard"
}

# On the VM

azureuser@vm-web:~$ cloud-init status --wait
status: done
azureuser@vm-web:~$ sudo systemctl status nginx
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
azureuser@vm-web:~$ cat /etc/os-release | head -3
PRETTY_NAME="Ubuntu 24.04.5 LTS"
NAME="Ubuntu"
VERSION_ID="24.04"
azureuser@vm-web:~$ sudo systemctl status nginx --no-pager
● nginx.service - A high performance web server and a reverse proxy server
Loaded: loaded (/usr/lib/systemd/system/nginx.service; enabled; preset: enabled)
Active: active (running) since Sun 2026-12-06 06:08:19 UTC; 25min ago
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
azureuser@vm-web:~$ sudo ufw status verbose
Status: active
Logging: on (low)
Default: deny (incoming), allow (outgoing), disabled (routed)
New profiles: skip
To Action From

---

22/tcp (OpenSSH) ALLOW IN Anywhere  
80/tcp (Nginx HTTP) ALLOW IN Anywhere  
443/tcp (Nginx HTTPS) ALLOW IN Anywhere  
22/tcp (OpenSSH (v6)) ALLOW IN Anywhere (v6)  
80/tcp (Nginx HTTP (v6)) ALLOW IN Anywhere (v6)  
443/tcp (Nginx HTTPS (v6)) ALLOW IN Anywhere (v6)
azureuser@vm-web:~$ sudo ss -tlnp
State Recv-Q Send-Q Local Address:Port Peer Address:Port Process  
LISTEN 0 4096 0.0.0.0:22 0.0.0.0:_ users:(("sshd",pid=2501,fd=3),("systemd",pid=1,fd=94))  
LISTEN 0 511 0.0.0.0:80 0.0.0.0:_ users:(("nginx",pid=2090,fd=5),("nginx",pid=2089,fd=5),("nginx",pid=2086,fd=5))  
LISTEN 0 4096 127.0.0.54:53 0.0.0.0:_ users:(("systemd-resolve",pid=520,fd=17))  
LISTEN 0 4096 127.0.0.53%lo:53 0.0.0.0:_ users:(("systemd-resolve",pid=520,fd=15))  
LISTEN 0 4096 [::]:22 [::]:_ users:(("sshd",pid=2501,fd=4),("systemd",pid=1,fd=119))  
LISTEN 0 511 [::]:80 [::]:_ users:(("nginx",pid=2090,fd=6),("nginx",pid=2089,fd=6),("nginx",pid=2086,fd=6))  
azureuser@vm-web:~$ curl -I localhost
HTTP/1.1 200 OK
Server: nginx/1.24.0 (Ubuntu)
Date: Sun, 06 Dec 2026 06:33:45 GMT
Content-Type: text/html
Content-Length: 347
Last-Modified: Sun, 06 Dec 2026 06:07:57 GMT
Connection: keep-alive
ETag: "6b14fbbd-15b"
Accept-Ranges: bytes

# prove that firewall works

PS> curl.exe -I http://$IP
HTTP/1.1 200 OK
Server: nginx/1.24.0 (Ubuntu)
Date: Sun, 06 Dec 2026 06:34:28 GMT
Content-Type: text/html
Content-Length: 347
Last-Modified: Sun, 06 Dec 2026 06:07:57 GMT
Connection: keep-alive
ETag: "6b14fbbd-15b"
Accept-Ranges: bytes
