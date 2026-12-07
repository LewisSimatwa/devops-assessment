variable "prefix" {
  type    = string
  default = "tf-devops"
}

variable "location" {
  type    = string
  default = "indiasouthcentral"
}

variable "vm_size" {
  type    = string
  default = "Standard_D2as_v4"
}

variable "admin_username" {
  type    = string
  default = "azureuser"
}

variable "ssh_public_key_path" {
  type        = string
  description = "C:/Users/Sophy/.ssh/azure_devops.pub"
}

variable "my_ip_cidr" {
  type        = string
  description = "Your public IP as x.x.x.x/32, the only source allowed to SSH"
}