output "public_ip" {
  value = azurerm_public_ip.pip.ip_address
}

output "ssh_command" {
  value = "ssh -i <path-to-private-key> ${var.admin_username}@${azurerm_public_ip.pip.ip_address}"
}