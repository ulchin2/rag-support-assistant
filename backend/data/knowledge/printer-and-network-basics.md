# Printer and local network basics

For a printer that stopped printing, check the physical layer first: power, paper, toner, and network cable or Wi-Fi status. Then clear stuck jobs from the print queue, because a single corrupted job blocks everything behind it. Restarting the Print Spooler service on Windows resolves many queue problems without reinstalling drivers.

If several users lost access to the same printer or shared folder, suspect the network instead of individual computers. Ping the device by IP address and by hostname: if the IP works but the hostname fails, it is a DNS problem; if both fail, check the switch port, VLAN, and whether the device received a valid IP address from DHCP.

Document the root cause in the ticket, not only the fix. Repeated "restarted the spooler" notes without a cause hide patterns that would justify replacing the printer or fixing the driver.

Em português: impressora que não imprime pede checagem física, limpeza da fila de impressão e teste de ping por IP e por nome para separar problema de DNS de problema de rede.
