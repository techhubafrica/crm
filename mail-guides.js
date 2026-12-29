/**
 * Interactive SMTP & Email Setup Assistant (inspired by Succession MailConfigPanel)
 * + Live Public Platform Config Hydrator for Campaign Studio.
 */
(function (global) {
    'use strict';

    const STUDIO_MAIL_GUIDES = [
        {
            id: 'free-gmail',
            category: 'free',
            name: 'Gmail / Google App Password',
            badge: 'No cPanel needed',
            subtitle: 'Connect any personal Gmail or Google Workspace inbox in 60 seconds',
            provider: 'google',
            host: 'smtp.gmail.com',
            port: 587,
            encryption: 'tls',
            portalLabel: 'Open Google App Passwords',
            portalUrl: 'https://myaccount.google.com/apppasswords',
            steps: [
                'Open [Google Account → Security](https://myaccount.google.com/security) and turn on [2-Step Verification](https://myaccount.google.com/signinoptions/twosv) if it is not enabled yet.',
                'Open [Google App Passwords](https://myaccount.google.com/apppasswords), enter a name like "Campaign Studio", and click Create.',
                'Copy the 16-character App Password Google generates (spaces are ignored automatically).',
                'Enter your Gmail address and paste the 16-character App Password in the form below, then click Verify & connect Gmail.'
            ],
            dnsTip: 'No DNS changes are needed for @gmail.com addresses. If you use Google Workspace on your own domain, confirm SPF includes include:_spf.google.com.',
            troubleshooting: 'If Google says "535 Username and Password not accepted", make sure you pasted the 16-character App Password rather than your normal Gmail login password.'
        },
        {
            id: 'godaddy-m365',
            category: 'domain',
            name: 'GoDaddy (Microsoft 365)',
            badge: 'Own Domain',
            subtitle: 'GoDaddy domains using Microsoft 365 / Professional Email',
            provider: 'microsoft',
            host: 'smtp.office365.com',
            port: 587,
            encryption: 'tls',
            portalLabel: 'Open GoDaddy Email & Office',
            portalUrl: 'https://productivity.godaddy.com/',
            steps: [
                'Sign in to [GoDaddy Email & Office](https://productivity.godaddy.com/) and click Manage next to your email plan.',
                'Click Manage next to your mailbox, open Advanced Settings, toggle SMTP Authentication ON, and save ([SMTP AUTH help](https://www.godaddy.com/help/enable-smtp-authentication-40981)).',
                'If MFA is enabled, open [Microsoft Security Info](https://mysignins.microsoft.com/security-info) → Add sign-in method → App password.',
                'Click Apply GoDaddy settings above, enter your full domain email + password/App Password below, and click Check & Save.'
            ],
            dnsTip: 'Ensure SPF includes include:spf.protection.outlook.com and verify DMARC under Domain settings.',
            troubleshooting: 'If you receive "535 Authentication unsuccessful", verify SMTP AUTH is enabled on that mailbox in GoDaddy Email & Office.'
        },
        {
            id: 'godaddy-cpanel',
            category: 'domain',
            name: 'GoDaddy (cPanel / Webmail)',
            badge: 'Own Domain',
            subtitle: 'GoDaddy cPanel hosting or Workspace Email',
            provider: 'webmail',
            host: 'smtpout.secureserver.net',
            port: 465,
            encryption: 'ssl',
            portalLabel: 'Open GoDaddy My Products',
            portalUrl: 'https://product.godaddy.com/',
            steps: [
                'Open [GoDaddy My Products](https://product.godaddy.com/) → Web Hosting → Manage → cPanel Admin.',
                'Open Email → Email Accounts, find or create your mailbox, and click Connect Devices ([cPanel docs](https://docs.cpanel.net/cpanel/email/email-accounts/)).',
                'Use your cPanel Outgoing Server (usually mail.yourdomain.com:465 SSL or smtpout.secureserver.net:465 SSL).',
                'Click Apply GoDaddy settings above, enter your full email address and mailbox password below, then click Check & Save.'
            ],
            dnsTip: 'Check cPanel → Email Deliverability to ensure SPF and DKIM TXT records are active.',
            troubleshooting: 'On shared cPanel hosting, replace smtpout.secureserver.net with mail.yourdomain.com if connections are refused.'
        },
        {
            id: 'namecheap-private',
            category: 'domain',
            name: 'Namecheap Private Email',
            badge: 'Own Domain',
            subtitle: 'Namecheap Business / Private Email mailboxes',
            provider: 'webmail',
            host: 'mail.privateemail.com',
            port: 587,
            encryption: 'tls',
            portalLabel: 'Open Namecheap Private Email',
            portalUrl: 'https://ap.www.namecheap.com/domains/privateemail/',
            steps: [
                'Sign in to [Namecheap Private Email](https://ap.www.namecheap.com/domains/privateemail/) → Manage → confirm your mailbox and password.',
                'Open [Namecheap Domain List](https://ap.www.namecheap.com/domains/list/) → Advanced DNS and confirm Mail Settings is set to Private Email so MX and SPF records stay active.',
                'Click Apply Namecheap settings above (mail.privateemail.com, port 587 STARTTLS), enter credentials below, and connect.'
            ],
            dnsTip: 'SPF should include include:spf.privateemail.com.',
            troubleshooting: 'If port 587 STARTTLS times out, switch Security to SSL/TLS on port 465 with the same host.'
        },
        {
            id: 'hostinger-hpanel',
            category: 'domain',
            name: 'Hostinger (hPanel Email)',
            badge: 'Own Domain',
            subtitle: 'Hostinger Business / hPanel custom domain email',
            provider: 'webmail',
            host: 'smtp.hostinger.com',
            port: 465,
            encryption: 'ssl',
            portalLabel: 'Open Hostinger hPanel',
            portalUrl: 'https://hpanel.hostinger.com/',
            steps: [
                'Open [Hostinger hPanel Emails](https://hpanel.hostinger.com/emails) → select your domain → Email Accounts.',
                'Confirm your mailbox password and verify SMTP access under Connect Apps & Devices ([Hostinger SMTP guide](https://support.hostinger.com/en/articles/1583241-how-to-get-email-account-configuration-details)).',
                'Click Apply Hostinger settings above (smtp.hostinger.com, port 465 SSL/TLS), enter credentials below, and connect.'
            ],
            dnsTip: 'Verify SPF TXT v=spf1 include:_spf.mail.hostinger.com ~all in Hostinger DNS Zone Editor.',
            troubleshooting: 'If your Hostinger mailbox runs on Titan Mail, choose Hostinger (Titan Mail) in the dropdown instead.'
        },
        {
            id: 'hostinger-titan',
            category: 'domain',
            name: 'Hostinger (Titan Mail)',
            badge: 'Own Domain',
            subtitle: 'Titan Business Email via Hostinger, Name.com, or DreamHost',
            provider: 'webmail',
            host: 'smtp.titan.email',
            port: 465,
            encryption: 'ssl',
            portalLabel: 'Open Titan Mail Help',
            portalUrl: 'https://support.titan.email/hc/en-us/articles/360038838593',
            steps: [
                'Sign in to [Titan Webmail](https://app.titan.email/) → Settings → Enable Titan on other apps (IMAP/SMTP access).',
                'Use outgoing server smtp.titan.email on port 465 SSL/TLS (or 587 STARTTLS).',
                'Enter your full Titan email address and password below, then click Check and connect.'
            ],
            dnsTip: 'Ensure your domain DNS includes Titan SPF (include:spf.titan.email) and DKIM records.',
            troubleshooting: 'If authentication fails, confirm "Enable Titan on other apps" is toggled ON in Titan Settings.'
        },
        {
            id: 'google-workspace',
            category: 'domain',
            name: 'Google Workspace (Custom Domain)',
            badge: 'Own Domain',
            subtitle: 'Organization email hosted on Google Workspace (you@yourorg.org)',
            provider: 'google',
            host: 'smtp.gmail.com',
            port: 587,
            encryption: 'tls',
            portalLabel: 'Open Google App Passwords',
            portalUrl: 'https://myaccount.google.com/apppasswords',
            steps: [
                'Open [Google Account → Security](https://myaccount.google.com/security) on your domain mailbox and turn on [2-Step Verification](https://myaccount.google.com/signinoptions/twosv).',
                'Create a 16-character App Password at [Google App Passwords](https://myaccount.google.com/apppasswords).',
                'Apply Google Workspace settings (smtp.gmail.com, port 587 STARTTLS), enter your full domain email + App Password, and connect.'
            ],
            dnsTip: 'Confirm SPF includes include:_spf.google.com and enable DKIM in Google Admin Console → Apps → Gmail.',
            troubleshooting: 'If App Passwords is hidden, your Google Workspace admin must enable 2-Step Verification enforcement in Admin Console.'
        },
        {
            id: 'microsoft-365',
            category: 'domain',
            name: 'Microsoft 365 / Outlook Business',
            badge: 'Own Domain',
            subtitle: 'Exchange Online & Microsoft 365 custom domain mailboxes',
            provider: 'microsoft',
            host: 'smtp.office365.com',
            port: 587,
            encryption: 'tls',
            portalLabel: 'Open Microsoft 365 Admin',
            portalUrl: 'https://admin.microsoft.com/',
            steps: [
                'In [Microsoft 365 Admin Center](https://admin.microsoft.com/) → Users → Active users → select mailbox → Mail → Manage email apps → enable Authenticated SMTP.',
                'If MFA is enabled, generate an App Password in [Microsoft Security Info](https://mysignins.microsoft.com/security-info).',
                'Use smtp.office365.com on port 587 STARTTLS with your full work email and password/App Password.'
            ],
            dnsTip: 'Verify SPF includes include:spf.protection.outlook.com.',
            troubleshooting: 'Security Defaults in Entra ID may block SMTP AUTH; disable Security Defaults or configure Conditional Access for SMTP.'
        },
        {
            id: 'zoho-mail',
            category: 'domain',
            name: 'Zoho Mail (Global)',
            badge: 'Own Domain',
            subtitle: 'Zoho Workplace custom domain email (.com / US / Africa)',
            provider: 'zoho',
            host: 'smtp.zoho.com',
            port: 465,
            encryption: 'ssl',
            portalLabel: 'Open Zoho Security / App Passwords',
            portalUrl: 'https://accounts.zoho.com/home#security/security_pwd',
            steps: [
                'Open [Zoho Mail Accounts](https://mail.zoho.com/zm/#settings/all/mailaccounts) and make sure SMTP Access is enabled for your mailbox.',
                'If 2FA is active, create an Application-Specific Password in [Zoho Account Security](https://accounts.zoho.com/home#security/security_pwd).',
                'Click Apply Zoho settings above (smtp.zoho.com, port 465 SSL/TLS), enter your full email + password below, and connect.'
            ],
            dnsTip: 'SPF should include include:zoho.com and verify DKIM under Zoho Mail Admin Console → Domains.',
            troubleshooting: 'Zoho requires the From address to match the authenticated Zoho mailbox or verified alias.'
        },
        {
            id: 'zoho-eu',
            category: 'domain',
            name: 'Zoho Mail (Europe / EU)',
            badge: 'Own Domain',
            subtitle: 'Zoho Workplace hosted in the EU data center',
            provider: 'zoho',
            host: 'smtp.zoho.eu',
            port: 465,
            encryption: 'ssl',
            portalLabel: 'Open Zoho EU Security',
            portalUrl: 'https://accounts.zoho.eu/home#security/security_pwd',
            steps: [
                'Enable SMTP Access in [Zoho Mail EU Settings](https://mail.zoho.eu/).',
                'Generate an App Password under [Zoho EU Security](https://accounts.zoho.eu/home#security/security_pwd) if 2FA is on.',
                'Connect with smtp.zoho.eu on port 465 SSL/TLS.'
            ],
            dnsTip: 'SPF should include include:zoho.eu.',
            troubleshooting: 'If your account is hosted in India or Australia, change the host to smtp.zoho.in or smtp.zoho.com.au.'
        },
        {
            id: 'bluehost-cpanel',
            category: 'domain',
            name: 'Bluehost / SiteGround / HostGator',
            badge: 'Own Domain',
            subtitle: 'Shared web hosting mailboxes (cPanel / Site Tools)',
            provider: 'webmail',
            host: 'mail.yourdomain.com',
            port: 465,
            encryption: 'ssl',
            portalLabel: 'Hosting Email Setup Guide',
            portalUrl: 'https://docs.cpanel.net/cpanel/email/email-accounts/',
            steps: [
                'Open your hosting panel (Bluehost, SiteGround Site Tools, or HostGator cPanel) → Email Accounts → Connect Devices / Mail Configuration.',
                'Replace mail.yourdomain.com with your actual domain outgoing server hostname.',
                'Enter your full mailbox email and password, then click Check and connect.'
            ],
            dnsTip: 'Confirm SPF and DKIM are active in your host’s Email Deliverability / DNS zone tool.',
            troubleshooting: 'Some hosts use their cluster hostname (e.g. box123.bluehost.com) for SSL certificate matching.'
        },
        {
            id: 'dreamhost',
            category: 'domain',
            name: 'DreamHost Mail',
            badge: 'Own Domain',
            subtitle: 'DreamHost custom domain email',
            provider: 'webmail',
            host: 'smtp.dreamhost.com',
            port: 465,
            encryption: 'ssl',
            portalLabel: 'Open DreamHost Panel',
            portalUrl: 'https://panel.dreamhost.com/',
            steps: [
                'Sign in to [DreamHost Panel](https://panel.dreamhost.com/) → Mail → Manage Email to confirm your mailbox address and password.',
                'Use smtp.dreamhost.com on port 465 SSL/TLS (or 587 STARTTLS) and connect below.'
            ],
            dnsTip: 'DreamHost automatically manages SPF and DKIM when your domain uses DreamHost DNS.',
            troubleshooting: 'Verify your mailbox is set as a Fully Hosted email address rather than a forward-only alias.'
        },
        {
            id: 'icloud-domain',
            category: 'domain',
            name: 'Apple iCloud+ Custom Domain',
            badge: 'Own Domain',
            subtitle: 'Custom email domains hosted with Apple iCloud+',
            provider: 'webmail',
            host: 'smtp.mail.me.com',
            port: 587,
            encryption: 'tls',
            portalLabel: 'Open Apple Account Security',
            portalUrl: 'https://account.apple.com/account/manage',
            steps: [
                'Sign in to [Apple Account](https://account.apple.com/account/manage) → Sign-In and Security → App-Specific Passwords → generate a password.',
                'Use smtp.mail.me.com on port 587 STARTTLS with your Apple ID email and the App-Specific Password.'
            ],
            dnsTip: 'Apple iCloud+ guides you through adding MX, SPF (include:icloud.com), and DKIM CNAME records.',
            troubleshooting: 'Always use your primary Apple Account email as the SMTP Username, then add your custom domain addresses in the Sending Emails list below.'
        },
        {
            id: 'yahoo-business',
            category: 'domain',
            name: 'Yahoo / Turbify Business Mail',
            badge: 'Own Domain',
            subtitle: 'Yahoo Small Business / Turbify custom domain mail',
            provider: 'webmail',
            host: 'smtp.bizmail.yahoo.com',
            port: 465,
            encryption: 'ssl',
            portalLabel: 'Open Yahoo Security',
            portalUrl: 'https://login.yahoo.com/account/security',
            steps: [
                'Open [Yahoo Account Security](https://login.yahoo.com/account/security) → Generate app password.',
                'Use smtp.bizmail.yahoo.com on port 465 SSL/TLS with your full business email and App Password.'
            ],
            dnsTip: 'Confirm Yahoo Business Mail SPF and DKIM records are published in Turbify DNS.',
            troubleshooting: 'Regular account passwords are rejected over SMTP; an App Password is required.'
        },
        {
            id: 'amazon-ses',
            category: 'domain',
            name: 'Amazon SES (SMTP)',
            badge: 'Own Domain',
            subtitle: 'AWS Simple Email Service high-volume transactional SMTP',
            provider: 'webmail',
            host: 'email-smtp.us-east-1.amazonaws.com',
            port: 587,
            encryption: 'tls',
            portalLabel: 'Open AWS SES Console',
            portalUrl: 'https://console.aws.amazon.com/ses/',
            steps: [
                'Open [AWS SES Console](https://console.aws.amazon.com/ses/) → Verified identities → verify your sending domain.',
                'Open SMTP settings → Create SMTP credentials to obtain your SMTP Username and Password.',
                'Match the SMTP host region (e.g. email-smtp.eu-west-1.amazonaws.com), port 587 STARTTLS, and connect.'
            ],
            dnsTip: 'SES Easy DKIM automatically provides 3 CNAME records for high deliverability.',
            troubleshooting: 'New AWS SES accounts start in Sandbox mode and can only mail verified addresses until production access is requested.'
        },
        {
            id: 'mailgun',
            category: 'domain',
            name: 'Mailgun SMTP',
            badge: 'Own Domain',
            subtitle: 'Mailgun verified domain SMTP relay',
            provider: 'mailgun',
            host: 'smtp.mailgun.org',
            port: 587,
            encryption: 'tls',
            portalLabel: 'Open Mailgun Dashboard',
            portalUrl: 'https://app.mailgun.com/',
            steps: [
                'Open [Mailgun Dashboard](https://app.mailgun.com/) → Sending → Domains → select your verified domain → SMTP credentials.',
                'Copy your SMTP login (e.g. postmaster@yourdomain.com) and password.',
                'Connect with smtp.mailgun.org (or smtp.eu.mailgun.org for EU) on port 587 STARTTLS.'
            ],
            dnsTip: 'Verify SPF, DKIM, and tracking CNAME records are green in Mailgun Domain Settings.',
            troubleshooting: 'For EU domains, change the host from smtp.mailgun.org to smtp.eu.mailgun.org.'
        },
        {
            id: 'postmark',
            category: 'domain',
            name: 'Postmark SMTP',
            badge: 'Own Domain',
            subtitle: 'Postmark fast transactional & broadcast SMTP',
            provider: 'webmail',
            host: 'smtp.postmarkapp.com',
            port: 587,
            encryption: 'tls',
            portalLabel: 'Open Postmark Dashboard',
            portalUrl: 'https://account.postmarkapp.com/',
            steps: [
                'Open [Postmark](https://account.postmarkapp.com/) → Sender Signatures → verify your domain.',
                'Open your Server → API Tokens → copy the Server API Token (used as BOTH SMTP Username and Password).',
                'Connect with smtp.postmarkapp.com on port 587 STARTTLS.'
            ],
            dnsTip: 'Publish Postmark DKIM TXT and Return-Path CNAME records in your domain DNS.',
            troubleshooting: 'Make sure the exact Postmark Server API Token is entered for both Username and Password.'
        },
        {
            id: 'sendgrid',
            category: 'domain',
            name: 'SendGrid SMTP',
            badge: 'Own Domain',
            subtitle: 'Twilio SendGrid SMTP relay',
            provider: 'webmail',
            host: 'smtp.sendgrid.net',
            port: 587,
            encryption: 'tls',
            portalLabel: 'Open SendGrid API Keys',
            portalUrl: 'https://app.sendgrid.com/settings/api_keys',
            steps: [
                'Open [SendGrid Sender Authentication](https://app.sendgrid.com/settings/sender_auth) and authenticate your domain.',
                'Open [SendGrid API Keys](https://app.sendgrid.com/settings/api_keys) → Create API Key with Mail Send permission.',
                'Enter literal "apikey" as the SMTP Username and your SG.xxx key as Password on smtp.sendgrid.net (port 587).'
            ],
            dnsTip: 'Complete SendGrid Automated Security DNS CNAME records before sending.',
            troubleshooting: 'The SMTP Username for SendGrid is always the literal word apikey.'
        },
        {
            id: 'cpanel-generic',
            category: 'domain',
            name: 'cPanel / Roundcube / Plesk / Custom SMTP',
            badge: 'Own Domain',
            subtitle: 'Any cPanel, Plesk, DirectAdmin, Roundcube, or custom mail server',
            provider: 'webmail',
            host: '',
            port: 465,
            encryption: 'ssl',
            portalLabel: 'cPanel Email Docs',
            portalUrl: 'https://docs.cpanel.net/cpanel/email/email-accounts/',
            steps: [
                'Log in to your hosting cPanel → Email → Email Accounts → click Connect Devices next to your mailbox ([cPanel Email Accounts docs](https://docs.cpanel.net/cpanel/email/email-accounts/)).',
                'Copy the Outgoing Server hostname (typically mail.yourdomain.com) and port (465 SSL/TLS or 587 STARTTLS).',
                'Verify SPF and DKIM under Email Deliverability ([cPanel Deliverability docs](https://docs.cpanel.net/cpanel/email/email-deliverability/)), then enter your mailbox username and password below and click Check & Save.'
            ],
            dnsTip: 'In cPanel → Email Deliverability, click Repair to auto-install valid SPF and DKIM records.',
            troubleshooting: 'If mail.yourdomain.com fails TLS verification, use the server hostname listed in Connect Devices.'
        }
    ];

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    /**
     * Mounts the Succession-style Quick Gmail vs Own Domain mode switcher +
     * interactive collapsible Provider Setup Guides inside a container element.
     */
    function mountMailSetupAssistant(container, opts) {
        if (!container || container.dataset.mailAssistantReady === '1') return;
        container.dataset.mailAssistantReady = '1';
        const options = opts || {};
        let mode = options.initialMode || 'gmail';
        let guideCat = mode === 'gmail' ? 'free' : 'domain';
        let selectedGuideId = mode === 'gmail' ? 'free-gmail' : 'godaddy-m365';
        let guideOpen = false;

        container.innerHTML = '';
        const root = el('div', 'mail-assist');

        // 1. Setup Mode Switcher Cards
        const switcherHead = el('div', 'mail-assist-head');
        switcherHead.append(
            el('h4', '', 'Choose how you want to set up email'),
            el('p', '', 'No cPanel or custom domain? Use Quick Gmail Setup with a Google App Password — or switch to Own Domain / cPanel / GoDaddy / Namecheap / Zoho.')
        );
        const modeGrid = el('div', 'mail-mode-grid');

        const gmailBtn = document.createElement('button');
        gmailBtn.type = 'button';
        gmailBtn.className = 'mail-mode-card';
        gmailBtn.innerHTML = `
            <span class="mail-mode-ico" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l1.8 4.6L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.9L12 3z"/></svg>
            </span>
            <span class="mail-mode-copy">
                <span class="mail-mode-row"><strong>Quick Gmail Setup</strong><em class="mail-pill-ok">No cPanel needed</em></span>
                <small>Connect any Gmail or Google Workspace inbox in 60 seconds with a 16-character App Password.</small>
            </span>`;

        const domainBtn = document.createElement('button');
        domainBtn.type = 'button';
        domainBtn.className = 'mail-mode-card';
        domainBtn.innerHTML = `
            <span class="mail-mode-ico is-domain" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><path d="M6 7h.01M6 17h.01"/></svg>
            </span>
            <span class="mail-mode-copy">
                <span class="mail-mode-row"><strong>Own Domain / cPanel / Custom SMTP</strong><em class="mail-pill-muted">Custom server</em></span>
                <small>GoDaddy, Namecheap, Hostinger, cPanel, Microsoft 365, Zoho, or any custom SMTP server.</small>
            </span>`;

        modeGrid.append(gmailBtn, domainBtn);

        // 2. Quick Gmail 1-Click Form
        const quickBox = el('form', 'mail-quick-gmail');
        quickBox.noValidate = true;
        quickBox.autocomplete = 'off';
        const qId = options.idPrefix || 'qg';
        quickBox.innerHTML = `
            <div class="mail-quick-head">
                <div>
                    <strong>Connect Gmail in one step</strong>
                    <p>Automatically configures <code>smtp.gmail.com</code> (Port 587 · STARTTLS), verifies your login, and saves credentials strictly on the server.</p>
                </div>
                <a class="mail-portal-link" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener">Get Google App Password ↗</a>
            </div>
            <div class="set-grid">
                <label class="set-field">
                    <span>Sender display name${options.lockSenderName ? ' (Official institution name)' : ''}</span>
                    <input class="modern-input" id="${qId}SenderName" placeholder="${options.defaultSenderName || 'Tech Hub Africa'}" value="${options.lockSenderName && options.defaultSenderName ? options.defaultSenderName : ''}" maxlength="120"${options.lockSenderName ? ' readonly' : ''}>
                </label>
                <label class="set-field">
                    <span>Gmail / Google Workspace address</span>
                    <input class="modern-input" id="${qId}Email" type="email" placeholder="you@gmail.com" required>
                </label>
                <div class="set-field set-span-2">
                    <span>16-character Google App Password</span>
                    <div class="password-wrap">
                        <input class="modern-input" id="${qId}AppPass" type="password" autocomplete="new-password" placeholder="xxxx xxxx xxxx xxxx" required>
                        <button type="button" class="login-eye" data-toggle-password="${qId}AppPass" aria-label="Show password">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                        </button>
                    </div>
                    <small>Turn on 2-Step Verification in Google Account → Security, then create an App Password.</small>
                </div>
            </div>
            <div class="set-actions">
                <button type="submit" class="btn-primary" id="${qId}ConnectBtn">Verify &amp; connect Gmail</button>
                <span class="mail-quick-status" id="${qId}Status" aria-live="polite"></span>
            </div>
        `;

        // Password toggle inside quickBox
        const eyeBtn = quickBox.querySelector('[data-toggle-password]');
        if (eyeBtn) {
            eyeBtn.addEventListener('click', () => {
                const inp = quickBox.querySelector(`#${qId}AppPass`);
                if (!inp) return;
                inp.type = inp.type === 'password' ? 'text' : 'password';
            });
        }

        quickBox.addEventListener('submit', async (event) => {
            event.preventDefault();
            const senderName = (quickBox.querySelector(`#${qId}SenderName`).value || '').trim();
            const email = (quickBox.querySelector(`#${qId}Email`).value || '').trim();
            const appPass = (quickBox.querySelector(`#${qId}AppPass`).value || '').replace(/\s+/g, '').trim();
            const status = quickBox.querySelector(`#${qId}Status`);
            const btn = quickBox.querySelector(`#${qId}ConnectBtn`);
            if (!email || !email.includes('@')) {
                status.textContent = 'Enter a valid Gmail or Google Workspace address.';
                status.className = 'mail-quick-status is-err';
                return;
            }
            if (!appPass || appPass.length < 8) {
                status.textContent = 'Paste your 16-character Google App Password.';
                status.className = 'mail-quick-status is-err';
                return;
            }
            btn.disabled = true;
            status.textContent = 'Verifying connection with smtp.gmail.com…';
            status.className = 'mail-quick-status';
            try {
                if (typeof options.onQuickGmail === 'function') {
                    const msg = await options.onQuickGmail({ senderName, email, password: appPass });
                    quickBox.querySelector(`#${qId}AppPass`).value = '';
                    status.textContent = msg || 'Gmail connected and verified!';
                    status.className = 'mail-quick-status is-ok';
                }
            } catch (err) {
                status.textContent = (err && err.message) || 'Could not verify Gmail SMTP.';
                status.className = 'mail-quick-status is-err';
            } finally {
                btn.disabled = false;
            }
        });

        // 3. Interactive Step-by-Step Setup Guides Drawer (placed BEFORE the configuration form)
        const guideWrap = el('div', 'mail-guide-drawer');
        const guideToggle = document.createElement('button');
        guideToggle.type = 'button';
        guideToggle.className = 'mail-guide-toggle';
        guideToggle.setAttribute('aria-expanded', 'false');
        guideToggle.innerHTML = `
            <span class="mail-guide-toggle-l">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                <strong class="mail-guide-title">Gmail App Password setup guide</strong>
                <span class="mail-guide-sub">How to turn on 2-Step Verification and generate your 16-character App Password</span>
            </span>
            <em class="mail-guide-chevron">Show guide</em>`;

        const guideBody = el('div', 'mail-guide-body');
        guideBody.hidden = true;

        function syncGuideHeader() {
            const titleEl = guideToggle.querySelector('.mail-guide-title');
            const subEl = guideToggle.querySelector('.mail-guide-sub');
            const chev = guideToggle.querySelector('.mail-guide-chevron');
            if (mode === 'gmail') {
                if (titleEl) titleEl.textContent = 'Gmail App Password setup guide';
                if (subEl) subEl.textContent = 'Turn on 2-Step Verification and generate a 16-character Google App Password';
                if (chev) chev.textContent = guideOpen ? 'Hide guide' : 'Show guide';
            } else {
                if (titleEl) titleEl.textContent = 'Own domain & SMTP provider setup guides';
                if (subEl) subEl.textContent = 'GoDaddy, Namecheap, Hostinger, cPanel, Microsoft 365 & Zoho';
                if (chev) chev.textContent = guideOpen ? 'Hide guides' : 'Show guides';
            }
            guideToggle.setAttribute('aria-expanded', guideOpen ? 'true' : 'false');
        }

        function renderGuideBody() {
            guideBody.innerHTML = '';
            // Strict mode isolation: Gmail mode shows ONLY Gmail guide; Own Domain mode shows ONLY domain/hosting guides.
            const list = mode === 'gmail'
                ? STUDIO_MAIL_GUIDES.filter((g) => g.category === 'free')
                : STUDIO_MAIL_GUIDES.filter((g) => g.category === 'domain');

            if (list.length > 1) {
                const pickerRow = el('div', 'mail-guide-select-row');
                const lbl = el('label', 'mail-guide-select-label', 'Choose your email provider');
                const sel = document.createElement('select');
                sel.className = 'modern-input mail-guide-select';
                sel.setAttribute('aria-label', 'Choose your email provider');
                list.forEach((g) => {
                    const opt = document.createElement('option');
                    opt.value = g.id;
                    opt.textContent = g.host ? `${g.name} (${g.host})` : g.name;
                    if (g.id === selectedGuideId) opt.selected = true;
                    sel.appendChild(opt);
                });
                sel.addEventListener('change', () => {
                    selectedGuideId = sel.value;
                    renderGuideBody();
                    const picked = list.find((g) => g.id === selectedGuideId);
                    if (picked && typeof options.onApplyGuide === 'function') {
                        options.onApplyGuide(picked, { silent: true });
                    }
                });
                pickerRow.append(lbl, sel);
                guideBody.appendChild(pickerRow);
            }

            const active = list.find((g) => g.id === selectedGuideId) || list[0];
            if (!active) return;

            const card = el('div', 'mail-guide-card');
            const top = el('div', 'mail-guide-card-head');
            const titleCol = el('div');
            titleCol.append(el('strong', '', active.name), el('p', '', active.subtitle));
            const actionsCol = el('div', 'mail-guide-card-actions');
            if (mode !== 'gmail') {
                const applyBtn = el('button', 'btn-secondary btn-small', `Apply ${active.name.split(' ')[0]} settings`);
                applyBtn.type = 'button';
                applyBtn.addEventListener('click', () => {
                    if (typeof options.onApplyGuide === 'function') {
                        options.onApplyGuide(active);
                    }
                });
                actionsCol.appendChild(applyBtn);
            }
            const portalA = el('a', 'mail-portal-link', `${active.portalLabel} ↗`);
            portalA.href = active.portalUrl;
            portalA.target = '_blank';
            portalA.rel = 'noopener';
            actionsCol.appendChild(portalA);
            top.append(titleCol, actionsCol);

            const specs = el('div', 'mail-guide-specs');
            specs.innerHTML = `
                <span><b>SMTP Host:</b> ${active.host || 'mail.yourdomain.com'}</span>
                <span><b>Port:</b> ${active.port}</span>
                <span><b>Security:</b> ${active.encryption === 'ssl' ? 'SSL/TLS' : 'STARTTLS'}</span>
            `;

            const ol = el('ol', 'mail-guide-steps');
            active.steps.forEach((step) => {
                const li = document.createElement('li');
                const re = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
                let last = 0;
                let m;
                while ((m = re.exec(step)) !== null) {
                    if (m.index > last) li.appendChild(document.createTextNode(step.slice(last, m.index)));
                    const a = document.createElement('a');
                    a.className = 'mail-step-link';
                    a.href = m[2];
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    a.textContent = `${m[1]} ↗`;
                    li.appendChild(a);
                    last = m.index + m[0].length;
                }
                if (last < step.length) li.appendChild(document.createTextNode(step.slice(last)));
                ol.appendChild(li);
            });

            const tips = el('div', 'mail-guide-tips');
            if (mode !== 'gmail' && active.dnsTip) {
                const t1 = el('p', '');
                t1.innerHTML = `<strong>DNS tip:</strong> ${active.dnsTip}`;
                tips.appendChild(t1);
            }
            if (active.troubleshooting) {
                const t2 = el('p', '');
                t2.innerHTML = `<strong>Troubleshooting:</strong> ${active.troubleshooting}`;
                tips.appendChild(t2);
            }

            card.append(top, specs, ol, tips);
            guideBody.appendChild(card);
        }

        guideToggle.addEventListener('click', () => {
            guideOpen = !guideOpen;
            guideBody.hidden = !guideOpen;
            syncGuideHeader();
            if (guideOpen) renderGuideBody();
        });

        guideWrap.append(guideToggle, guideBody);

        function setMode(next) {
            mode = next === 'advanced' ? 'advanced' : 'gmail';
            gmailBtn.classList.toggle('is-active', mode === 'gmail');
            domainBtn.classList.toggle('is-active', mode === 'advanced');
            quickBox.hidden = mode !== 'gmail';
            if (mode === 'gmail') {
                guideCat = 'free';
                selectedGuideId = 'free-gmail';
            } else {
                guideCat = 'domain';
                if (!STUDIO_MAIL_GUIDES.some((g) => g.category === 'domain' && g.id === selectedGuideId)) {
                    selectedGuideId = 'godaddy-m365';
                }
            }
            syncGuideHeader();
            if (guideOpen) renderGuideBody();
            if (typeof options.onModeChange === 'function') {
                options.onModeChange(mode);
            }
        }

        gmailBtn.addEventListener('click', () => setMode('gmail'));
        domainBtn.addEventListener('click', () => setMode('advanced'));

        // Order: Header -> Mode Switcher -> Show Guide Drawer -> Quick Gmail Form
        root.append(switcherHead, modeGrid, guideWrap, quickBox);
        container.appendChild(root);

        setMode(mode);

        return {
            setMode,
            getMode() { return mode; },
            prefillQuickGmail(senderName, email) {
                const n = quickBox.querySelector(`#${qId}SenderName`);
                const e = quickBox.querySelector(`#${qId}Email`);
                if (n && senderName && !n.value) n.value = senderName;
                if (e && email && !e.value) e.value = email;
            }
        };
    }

    /**
     * Fetches live public platform configuration (contact email, support email, phone,
     * hours, location, brand name, active payment methods) and updates public DOM nodes.
     */
    async function hydratePublicPlatformConfig() {
        try {
            const url = typeof studioScriptUrl === 'function'
                ? studioScriptUrl('library.php?view=public_config')
                : 'library.php?view=public_config';
            const key = typeof LIBRARY_WRITE_KEY === 'string' ? LIBRARY_WRITE_KEY : 'tha-campaign-library';
            const res = await fetch(url, {
                cache: 'no-store',
                headers: { 'X-Studio-Key': key }
            });
            const data = await res.json().catch(() => null);
            if (!data || !data.public) return null;
            const pub = data.public;
            const contactEmail = pub.contactEmail || pub.supportEmail || 'events@techhubafrica.org';
            const supportEmail = pub.supportEmail || contactEmail;

            document.querySelectorAll('[data-public-contact-email]').forEach((n) => {
                n.textContent = contactEmail;
                if (n.tagName === 'A') n.href = `mailto:${contactEmail}`;
            });
            document.querySelectorAll('[data-public-support-email]').forEach((n) => {
                n.textContent = supportEmail;
                if (n.tagName === 'A') n.href = `mailto:${supportEmail}`;
            });
            document.querySelectorAll('a[data-public-mailto]').forEach((a) => {
                a.href = `mailto:${contactEmail}`;
            });
            if (pub.supportPhone) {
                document.querySelectorAll('[data-public-phone]').forEach((n) => {
                    n.textContent = pub.supportPhone;
                    n.hidden = false;
                });
            }
            if (pub.supportHours) {
                document.querySelectorAll('[data-public-hours]').forEach((n) => {
                    n.textContent = pub.supportHours;
                });
            }
            if (pub.contactLocation) {
                document.querySelectorAll('[data-public-location]').forEach((n) => {
                    n.textContent = pub.contactLocation;
                });
            }
            if (pub.name) {
                document.querySelectorAll('[data-public-brand], .public-brand span').forEach((n) => {
                    n.textContent = pub.name;
                });
            }
            if (pub.currency) {
                global.__STUDIO_CURRENCY = String(pub.currency).toUpperCase();
            }
            if (pub.publicContactEnabled === false) {
                const contactSection = document.getElementById('contact');
                if (contactSection) contactSection.hidden = true;
            }
            if (pub.maintenanceMode || pub.platformStatus === 'maintenance') {
                let bar = document.getElementById('spPublicMaintBar');
                if (!bar && document.body) {
                    bar = document.createElement('div');
                    bar.id = 'spPublicMaintBar';
                    bar.style.cssText = 'background:#fef3c7;color:#92400e;border-bottom:1px solid #f59e0b;padding:8px 16px;text-align:center;font-size:0.86rem;font-weight:600;';
                    bar.textContent = 'Scheduled maintenance is currently in progress. Some live sending actions may be paused temporarily.';
                    document.body.prepend(bar);
                }
            }
            // Dynamically hydrate public plans on plans.html and home.html so admin plan/currency edits appear immediately
            const livePlans = Array.isArray(pub.plans) ? pub.plans.filter((p) => p && p.active !== false) : [];
            const money = (cents) => {
                if (typeof formatStudioMoney === 'function') return formatStudioMoney(cents, pub.currency);
                const symMap = { USD: '$', GHS: 'GH₵', EUR: '€', GBP: '£', NGN: '₦', KES: 'KSh ' };
                const sym = symMap[String(pub.currency || 'USD').toUpperCase()] || '$';
                return `${sym}${Math.round(Number(cents || 0) / 100).toLocaleString()}`;
            };
            if (livePlans.length) {
                const planListEl = document.getElementById('planList');
                if (planListEl) {
                    planListEl.innerHTML = '';
                    livePlans.forEach((plan) => {
                        const featured = plan.id === 'institution';
                        const card = document.createElement('a');
                        card.className = 'plan-card' + (featured ? ' is-featured' : '');
                        card.href = 'login#create';
                        card.innerHTML = (featured ? '<span class="plan-badge">Most teams</span>' : '')
                            + '<h3></h3><strong></strong><p class="plan-sends"></p><p class="plan-blurb"></p><span class="plan-go">Create an account</span>';
                        card.querySelector('h3').textContent = plan.name || plan.id;
                        card.querySelector('strong').textContent = Number(plan.amountCents || 0) <= 0
                            ? `${money(0)} / year`
                            : `${money(plan.amountCents)} / year`;
                        card.querySelector('.plan-sends').textContent = `${Number(plan.seats || 0)} seats · ${Number(plan.sends || 0).toLocaleString()} sends / month`;
                        card.querySelector('.plan-blurb').textContent = plan.blurb || '';
                        planListEl.appendChild(card);
                    });
                }
                const homePlansEl = document.querySelector('#plans .hx-plans');
                if (homePlansEl) {
                    const paid = livePlans.filter((p) => p.id !== 'free');
                    const show = paid.length ? paid : livePlans;
                    homePlansEl.innerHTML = '';
                    show.forEach((plan) => {
                        const hot = plan.id === 'institution';
                        const card = document.createElement('a');
                        card.className = 'hx-plan' + (hot ? ' is-hot' : '');
                        card.href = 'login#create';
                        const tag = hot ? 'Most teams' : (plan.id === 'starter' ? 'Starter' : plan.id === 'campus' ? 'Enterprise' : plan.id === 'global' ? 'Government' : 'Plan');
                        card.innerHTML = `<em></em><h3></h3><strong></strong><ul></ul><span class="hx-btn">Create an account</span>`;
                        card.querySelector('em').textContent = tag;
                        card.querySelector('h3').textContent = plan.name || plan.id;
                        card.querySelector('strong').innerHTML = `${money(plan.amountCents)} <small>/ year</small>`;
                        const ul = card.querySelector('ul');
                        [
                            `${Number(plan.seats || 0).toLocaleString()} seats`,
                            `${Number(plan.contactsLimit || plan.sends || 0).toLocaleString()} external contacts`,
                            `${Number(plan.sends || 0).toLocaleString()} sends / month`
                        ].forEach((line) => {
                            const li = document.createElement('li');
                            li.textContent = line;
                            ul.appendChild(li);
                        });
                        homePlansEl.appendChild(card);
                    });
                    // Sync compare table header prices if present
                    const ths = document.querySelectorAll('.sp-compare-table thead th');
                    const byId = new Map(livePlans.map((p) => [p.id, p]));
                    const order = ['starter', 'institution', 'campus', 'global'];
                    order.forEach((pid, idx) => {
                        const p = byId.get(pid);
                        const th = ths[idx + 1];
                        if (!p || !th) return;
                        const tier = th.querySelector('.sp-th-tier');
                        const price = th.querySelector('strong');
                        if (tier) tier.textContent = p.name || pid;
                        if (price) price.innerHTML = `${money(p.amountCents)}<small>/yr</small>`;
                    });
                }
            }
            return pub;
        } catch {
            return null;
        }
    }

    global.STUDIO_MAIL_GUIDES = STUDIO_MAIL_GUIDES;
    global.mountMailSetupAssistant = mountMailSetupAssistant;
    global.hydratePublicPlatformConfig = hydratePublicPlatformConfig;
})(window);
