# Password reset and account unlock (Active Directory)

When a user cannot sign in, first confirm whether the account is locked out or the password simply expired. In Active Directory Users and Computers, open the user properties and check the Account tab for the lockout status.

To unlock the account, clear the "Unlock account" checkbox state by selecting it and applying the change. To reset a forgotten password, right-click the user, choose "Reset Password", set a temporary password, and enable "User must change password at next logon" so the user defines a personal password immediately.

Never share passwords by chat or e-mail. Always verify the requester's identity through an approved channel before resetting credentials, and record the action in the support ticket. If lockouts repeat within a few hours, investigate stale credentials saved on phones, mapped drives, or scheduled tasks, because repeated lockouts usually mean an old password is still being presented somewhere.

Em português: para redefinir a senha ou desbloquear a conta no Active Directory, confirme a identidade do usuário, defina uma senha temporária e marque a opção de trocar a senha no próximo logon.
