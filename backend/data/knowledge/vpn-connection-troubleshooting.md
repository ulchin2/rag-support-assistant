# VPN connection troubleshooting

If the VPN client fails to connect, start with the basics: confirm the user has working internet access without the VPN, check that the system date and time are correct, and ask the user to restart the VPN client. Incorrect system time breaks certificate validation and is a common hidden cause.

Next, verify the credentials and multi-factor authentication. Expired passwords and stale MFA tokens produce generic connection errors that look like network problems. If authentication succeeds but internal resources do not load, test name resolution with nslookup against an internal hostname and ping the internal gateway to separate DNS issues from routing issues.

Collect evidence before escalating: the exact error message, the client version, the operating system, and the timestamp of the failure. Attach VPN client logs to the ticket so the network team does not need to ask for them again.

Em português: se a VPN não conecta, verifique a internet, a data e hora do sistema, as credenciais e o MFA antes de escalar para a equipe de redes.
