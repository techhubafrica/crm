const STUDIO_I18N_ROWS = [
    ['nav.dashboard', 'Dashboard', 'Tableau', 'Panel', 'Painel', 'لوحة'],
    ['nav.notifications', 'Notifications', 'Notifications', 'Notificaciones', 'Notificações', 'الإشعارات'],
    ['nav.admin', 'Admin', 'Admin', 'Admin', 'Admin', 'المنصة'],
    ['nav.campaign', 'Compose', 'Rédiger', 'Redactar', 'Escrever', 'إنشاء'],
    ['nav.audience', 'Audiences', 'Audiences', 'Audiencias', 'Públicos', 'الجماهير'],
    ['nav.people', 'Directory', 'Annuaire', 'Directorio', 'Diretório', 'الدليل'],
    ['nav.templates', 'Templates', 'Modèles', 'Plantillas', 'Modelos', 'القوالب'],
    ['nav.insights', 'Reports', 'Rapports', 'Informes', 'Relatórios', 'التقارير'],
    ['nav.responses', 'Inbox', 'Boîte', 'Bandeja', 'Caixa', 'الوارد'],
    ['nav.history', 'Sends', 'Envois', 'Envíos', 'Envios', 'الإرسال'],
    ['nav.recovery', 'Recovery', 'Récupération', 'Recuperación', 'Recuperação', 'الاسترجاع'],
    ['nav.institutions', 'Institutions', 'Institutions', 'Instituciones', 'Instituições', 'المؤسسات'],
    ['nav.settings', 'Settings', 'Réglages', 'Ajustes', 'Definições', 'الإعدادات'],
    ['nav.help', 'Help', 'Aide', 'Ayuda', 'Ajuda', 'المساعدة'],
    ['nav.signout', 'Sign out', 'Déconnexion', 'Salir', 'Sair', 'تسجيل الخروج'],
    ['nav.team', 'Team', 'Équipe', 'Equipo', 'Equipa', 'الفريق'],
    ['nav.billing', 'Billing', 'Facturation', 'Facturación', 'Faturação', 'الفوترة'],
    ['nav.group.home', 'Home', 'Accueil', 'Inicio', 'Início', 'الرئيسية'],
    ['nav.group.directory', 'Directory', 'Annuaire', 'Directorio', 'Diretório', 'الدليل'],
    ['nav.group.mail', 'Mail', 'Courrier', 'Correo', 'Correio', 'البريد'],
    ['nav.group.account', 'Account', 'Compte', 'Cuenta', 'Conta', 'الحساب'],
    ['nav.group.platform', 'Platform', 'Plateforme', 'Plataforma', 'Plataforma', 'المنصة'],
    ['nav.group.system', 'System', 'Système', 'Sistema', 'Sistema', 'النظام'],
    ['nav.admin.overview', 'Overview', 'Vue d’ensemble', 'Resumen', 'Visão geral', 'نظرة عامة'],
    ['nav.admin.users', 'Platform users', 'Utilisateurs plateforme', 'Usuarios de plataforma', 'Utilizadores da plataforma', 'مستخدمو المنصة'],
    ['nav.admin.support', 'Support', 'Assistance', 'Soporte', 'Suporte', 'الدعم'],
    ['nav.admin.audit', 'Audit log', 'Journal d’audit', 'Registro de auditoría', 'Registo de auditoria', 'سجل التدقيق'],
    ['nav.admin.notice', 'Announcements', 'Annonces', 'Avisos', 'Avisos', 'الإعلانات'],
    ['nav.admin.signin', 'Security', 'Sécurité', 'Seguridad', 'Segurança', 'الأمان'],
    ['nav.admin.relay', 'Mail relay', 'Relais de courrier', 'Relay de correo', 'Relay de correio', 'مرحّل البريد'],
    ['nav.admin.tracking', 'Tracking', 'Suivi', 'Seguimiento', 'Rastreio', 'التتبع'],
    ['nav.admin.plans', 'Plans & subscriptions', 'Forfaits et abonnements', 'Planes y suscripciones', 'Planos e subscrições', 'الخطط والاشتراكات'],
    ['nav.admin.infra', 'Email infrastructure', 'Infrastructure e-mail', 'Infraestructura de correo', 'Infraestrutura de correio', 'بنية البريد'],
    ['nav.admin.monitor', 'Email monitoring', 'Suivi des e-mails', 'Supervisión de correo', 'Monitorização de correio', 'مراقبة البريد'],
    ['nav.admin.analytics', 'Analytics', 'Analytique', 'Analítica', 'Análise', 'التحليلات'],
    ['nav.admin.settings', 'Platform settings', 'Réglages plateforme', 'Ajustes de plataforma', 'Definições da plataforma', 'إعدادات المنصة'],
    ['nav.departments', 'Branches & Units', 'Branches et unités', 'Sucursales y unidades', 'Filiais e unidades', 'الفروع والوحدات'],
    ['nav.group.workspace', 'My workspace', 'Mon espace', 'Mi espacio', 'O meu espaço', 'مساحتي'],
    ['common.save', 'Save', 'Enregistrer', 'Guardar', 'Guardar', 'حفظ'],
    ['common.cancel', 'Cancel', 'Annuler', 'Cancelar', 'Cancelar', 'إلغاء'],
    ['common.search', 'Search', 'Rechercher', 'Buscar', 'Pesquisar', 'بحث'],
    ['common.export', 'Export CSV', 'Exporter CSV', 'Exportar CSV', 'Exportar CSV', 'تصدير CSV'],
    ['common.import', 'Import', 'Importer', 'Importar', 'Importar', 'استيراد'],
    ['common.close', 'Close', 'Fermer', 'Cerrar', 'Fechar', 'إغلاق'],
    ['common.refresh', 'Refresh', 'Actualiser', 'Actualizar', 'Atualizar', 'تحديث'],
    ['common.language', 'Language', 'Langue', 'Idioma', 'Idioma', 'اللغة'],
    ['notify.title', 'Notifications', 'Notifications', 'Notificaciones', 'Notificações', 'الإشعارات'],
    ['notify.readAll', 'Mark all read', 'Tout marquer lu', 'Marcar todo leído', 'Marcar tudo como lido', 'تعيين الكل كمقروء'],
    ['notify.empty', 'No notifications yet.', 'Aucune notification pour le moment.', 'Aún no hay notificaciones.', 'Ainda sem notificações.', 'لا توجد إشعارات بعد.'],
    ['notify.help', 'Help & support', 'Aide et assistance', 'Ayuda y soporte', 'Ajuda e suporte', 'المساعدة والدعم'],
    ['dir.kicker', 'Directory', 'Annuaire', 'Directorio', 'Diretório', 'الدليل'],
    ['dir.lead', 'Your staff, your outside contacts, and the groups you send to. Each list keeps the details that matter for it.', 'Votre personnel, vos contacts externes et les groupes d’envoi. Chaque liste garde les informations qui lui conviennent.', 'Su personal, contactos externos y grupos de envío. Cada lista guarda los datos que le corresponden.', 'A sua equipa, contactos externos e grupos de envio. Cada lista guarda os dados que lhe importam.', 'موظفوك وجهات الاتصال الخارجية والمجموعات. كل قائمة تحتفظ بالبيانات المناسبة لها.'],
    ['dir.internal', 'Internal employees', 'Employés internes', 'Empleados internos', 'Colaboradores internos', 'الموظفون الداخليون'],
    ['dir.external', 'External contacts', 'Contacts externes', 'Contactos externos', 'Contactos externos', 'جهات الاتصال الخارجية'],
    ['dir.groups', 'Groups and segments', 'Groupes et segments', 'Grupos y segmentos', 'Grupos e segmentos', 'المجموعات والشرائح'],
    ['dir.unsubscribed', 'Unsubscribed', 'Désabonnés', 'Bajas', 'Cancelados', 'ملغى الاشتراك'],
    ['dir.addEmployee', 'Add employee', 'Ajouter un employé', 'Añadir empleado', 'Adicionar colaborador', 'إضافة موظف'],
    ['dir.addContact', 'Add contact', 'Ajouter un contact', 'Añadir contacto', 'Adicionar contacto', 'إضافة جهة اتصال'],
    ['dir.internalLead', 'Staff inside your institution. Internal mail skips the unsubscribe footer, so keep this list to real colleagues.', 'Le personnel de votre institution. Les courriers internes n’ont pas de lien de désabonnement.', 'Personal de su institución. El correo interno no lleva enlace de baja.', 'Pessoal da instituição. O correio interno não leva ligação de cancelamento.', 'موظفو مؤسستك. البريد الداخلي لا يتضمن رابط إلغاء الاشتراك.'],
    ['dir.externalLead', 'Clients, partners, leads and anyone outside your institution. External mail always carries an unsubscribe link.', 'Clients, partenaires et contacts hors institution. Le courrier externe comporte toujours un lien de désabonnement.', 'Clientes, socios y contactos externos. El correo externo siempre incluye baja.', 'Clientes, parceiros e contactos externos. O correio externo inclui sempre cancelamento.', 'العملاء والشركاء وأي شخص خارج المؤسسة. البريد الخارجي يتضمن دائماً إلغاء الاشتراك.'],
    ['dir.groupsLead', 'Groups update themselves: anyone who matches the rules today is included when you send.', 'Les groupes se mettent à jour seuls : toute personne qui correspond aux règles est incluse à l’envoi.', 'Los grupos se actualizan solos: quien cumpla las reglas entra en el envío.', 'Os grupos atualizam-se sozinhos: quem corresponder às regras entra no envio.', 'المجموعات تحدّث نفسها: من ينطبق عليه القواعد يُدرج عند الإرسال.'],
    ['dir.unsubLead', 'People who asked to stop receiving external mail, or bounced. Restore someone only if they asked to come back.', 'Personnes désabonnées ou en échec. Restaurez uniquement si elles l’ont demandé.', 'Personas dadas de baja o rebotadas. Restáurelas solo si lo pidieron.', 'Pessoas que cancelaram ou falharam. Restaure só se pedirem.', 'من ألغوا الاشتراك أو ارتدت رسائلهم. أعدهم فقط إذا طلبوا ذلك.'],
    ['rpt.kicker', 'Reports', 'Rapports', 'Informes', 'Relatórios', 'التقارير'],
    ['rpt.lead', 'Delivery, opens, clicks, replies and bounces for this institution. Pause if bounce rate climbs.', 'Livraison, ouvertures, clics, réponses et rejets. Pausez si le taux de rejet monte.', 'Entrega, aperturas, clics, respuestas y rebotes. Pause si sube el rebote.', 'Entrega, aberturas, cliques, respostas e devoluções. Pause se a taxa subir.', 'التسليم والفتح والنقر والرد والارتداد. أوقف الإرسال إذا ارتفع الارتداد.'],
    ['rpt.delivery', 'Delivered', 'Livrés', 'Entregados', 'Entregues', 'تم التسليم'],
    ['rpt.opens', 'Open rate', 'Taux d’ouverture', 'Tasa de apertura', 'Taxa de abertura', 'معدل الفتح'],
    ['rpt.clicks', 'Click rate', 'Taux de clic', 'Tasa de clics', 'Taxa de cliques', 'معدل النقر'],
    ['rpt.replies', 'Reply rate', 'Taux de réponse', 'Tasa de respuesta', 'Taxa de resposta', 'معدل الرد'],
    ['rpt.bounces', 'Bounce rate', 'Taux de rejet', 'Tasa de rebote', 'Taxa de devolução', 'معدل الارتداد'],
    ['rpt.unsubs', 'Unsubscribed', 'Désabonnés', 'Bajas', 'Cancelados', 'ملغى الاشتراك'],
    ['rpt.empty', 'Campaign reports appear after the first send.', 'Les rapports apparaissent après le premier envoi.', 'Los informes aparecen tras el primer envío.', 'Os relatórios aparecem após o primeiro envio.', 'تظهر التقارير بعد أول إرسال.'],
    ['rpt.funnel', 'Engagement funnel', 'Entonnoir d’engagement', 'Embudo de engagement', 'Funil de envolvimento', 'قمع التفاعل'],
    ['rpt.health', 'Deliverability', 'Délivrabilité', 'Entregabilidad', 'Entregabilidade', 'قابلية التسليم'],
    ['rpt.campaigns', 'Campaigns', 'Campagnes', 'Campañas', 'Campanhas', 'الحملات'],
    ['set.kicker', 'Settings', 'Réglages', 'Ajustes', 'Definições', 'الإعدادات'],
    ['set.lead', 'Your institution’s profile, how its mail is sent, and your own account.', 'Le profil de votre institution, l’envoi du courrier, et votre compte.', 'El perfil de su institución, el envío de correo y su cuenta.', 'O perfil da instituição, o envio de correio e a sua conta.', 'ملف مؤسستك، كيفية الإرسال، وحسابك.'],
    ['bill.kicker', 'Billing', 'Facturation', 'Facturación', 'Faturação', 'الفوترة'],
    ['bill.lead', 'Your institution uses Campaign Studio while its subscription is active. Plan changes and renewals are approved by the platform admin.', 'Votre institution utilise Campaign Studio tant que l’abonnement est actif. Les changements de forfait sont approuvés par l’admin plateforme.', 'Su institución usa Campaign Studio mientras la suscripción esté activa. Los cambios de plan los aprueba el admin de la plataforma.', 'A sua instituição usa o Campaign Studio enquanto a subscrição estiver ativa. Alterações de plano são aprovadas pelo admin da plataforma.', 'مؤسستك تستخدم Campaign Studio طالما الاشتراك نشط. تغييرات الخطة يعتمدها مدير المنصة.'],
    ['team.kicker', 'Administration', 'Administration', 'Administración', 'Administração', 'الإدارة'],
    ['team.lead', 'The people who can sign in to this institution, what each one may do, and a record of what changed.', 'Les personnes qui peuvent se connecter, ce que chacune peut faire, et l’historique des changements.', 'Las personas que pueden entrar, qué puede hacer cada una y el registro de cambios.', 'As pessoas que podem entrar, o que cada uma pode fazer e o registo de alterações.', 'من يمكنهم الدخول وماذا يفعلون وسجل التغييرات.'],
    ['team.title', 'Team & administration', 'Équipe et administration', 'Equipo y administración', 'Equipa e administração', 'الفريق والإدارة'],
    ['hist.kicker', 'Sends', 'Envois', 'Envíos', 'Envios', 'الإرسال'],
    ['hist.lead', 'The record of mail already accepted. A live queue can be paused or stopped from Compose while that tab stays open.', 'L’historique du courrier déjà accepté. Une file active peut être mise en pause depuis Rédiger.', 'El historial del correo ya aceptado. Una cola en vivo se puede pausar desde Redactar.', 'O registo do correio já aceite. Uma fila ativa pode ser pausada em Escrever.', 'سجل البريد المقبول. يمكن إيقاف الطابور من صفحة الإنشاء.'],
    ['inbox.kicker', 'Shared inbox', 'Boîte partagée', 'Bandeja compartida', 'Caixa partilhada', 'صندوق وارد مشترك'],
    ['inbox.lead', 'Replies that return through the message link land in this thread list.', 'Les réponses via le lien du message arrivent dans cette liste.', 'Las respuestas por el enlace del mensaje llegan a esta lista.', 'As respostas pelo link da mensagem chegam a esta lista.', 'الردود عبر رابط الرسالة تصل إلى هذه القائمة.'],
    ['tpl.kicker', 'Templates', 'Modèles', 'Plantillas', 'Modelos', 'القوالب'],
    ['tpl.lead', 'Save a layout once, then reuse it from Compose for the next internal update or external letter.', 'Enregistrez une mise en page, puis réutilisez-la depuis Rédiger.', 'Guarde un diseño y reutilícelo desde Redactar.', 'Guarde um layout e reutilize-o em Escrever.', 'احفظ تخطيطاً ثم أعد استخدامه من الإنشاء.'],
    ['aud.kicker', 'Audiences', 'Audiences', 'Audiencias', 'Públicos', 'الجماهير'],
    ['aud.lead', 'Group employees or external contacts, then choose that audience when you compose.', 'Regroupez employés ou contacts, puis choisissez l’audience à la rédaction.', 'Agrupe empleados o contactos y elija esa audiencia al redactar.', 'Agrupe colaboradores ou contactos e escolha esse público ao escrever.', 'جمّع الموظفين أو جهات الاتصال ثم اختر الجمهور عند الكتابة.'],
    ['dept.kicker', 'Organization structure', 'Structure de l’organisation', 'Estructura de la organización', 'Estrutura da organização', 'هيكل المؤسسة'],
    ['dept.title', 'Branches & Units', 'Branches et unités', 'Sucursales y unidades', 'Filiais e unidades', 'الفروع والوحدات'],
    ['dept.lead', 'Create your branches first, then organize departments, teams, and divisions under each branch so you can reach any group in one click.', 'Créez d’abord vos branches, puis organisez départements, équipes et divisions sous chaque branche.', 'Cree primero sus sucursales y luego organice departamentos, equipos y divisiones bajo cada sucursal.', 'Crie primeiro as suas filiais e organize departamentos, equipas e divisões sob cada filial.', 'أنشئ فروعك أولاً ثم نظم الأقسام والفرق والإدارات تحت كل فرع للتواصل بضغطة واحدة.'],
    ['compose.reminder.delay', 'Wait after sending', 'Attendre après l’envoi', 'Esperar tras el envío', 'Esperar após o envio', 'الانتظار بعد الإرسال'],
    ['compose.reminder.minutes', 'Minutes', 'Minutes', 'Minutos', 'Minutos', 'دقائق'],
    ['compose.reminder.hours', 'Hours', 'Heures', 'Horas', 'Horas', 'ساعات'],
    ['compose.reminder.onlyIf', 'Only if', 'Seulement si', 'Solo si', 'Apenas se', 'فقط إذا'],
    ['compose.reminder.notOpened', 'They have not opened', 'Ils n’ont pas ouvert', 'No han abierto', 'Não abriram', 'لم يفتحوا'],
    ['compose.reminder.notClicked', 'They have not clicked', 'Ils n’ont pas cliqué', 'No han hecho clic', 'Não clicaram', 'لم ينقروا'],
    ['compose.reminder.notReplied', 'They have not replied', 'Ils n’ont pas répondu', 'No han respondido', 'Não responderam', 'لم يردوا'],
    ['rec.kicker', 'Thirty days, then the vault', 'Trente jours, puis le coffre', 'Treinta días, luego la bóveda', 'Trinta dias, depois o cofre', 'ثلاثون يوماً ثم الخزنة'],
    ['rec.lead', 'Deleted items stay in Trash for 30 days. After that they leave Trash and wait in the Recovery Vault. From Trash, Archive, or the Vault you can restore items, or select several and delete them forever.', 'Les éléments restent 30 jours dans la corbeille, puis dans le coffre. Depuis la corbeille, les archives ou le coffre, restaurez ou sélectionnez pour supprimer définitivement.', 'Los eliminados permanecen 30 días en la papelera y luego en la bóveda. Desde papelera, archivo o bóveda puede restaurar o seleccionar varios para borrar para siempre.', 'Os eliminados ficam 30 dias no lixo e depois no cofre. No lixo, arquivo ou cofre pode restaurar ou selecionar vários para apagar para sempre.', 'المحذوفات تبقى 30 يوماً في المهملات ثم في الخزنة. من المهملات أو الأرشيف أو الخزنة يمكنك الاسترجاع أو تحديد عدة عناصر لحذفها نهائياً.'],
    ['dash.kicker', 'Institution', 'Institution', 'Institución', 'Instituição', 'المؤسسة'],
    ['role.platform', 'Platform admin', 'Admin plateforme', 'Admin de la plataforma', 'Admin da plataforma', 'مدير المنصة'],
    ['role.owner', 'Owner', 'Propriétaire', 'Propietario', 'Proprietário', 'المالك'],
    ['role.admin', 'Admin', 'Admin', 'Admin', 'Admin', 'مدير'],
    ['role.member', 'Member', 'Membre', 'Miembro', 'Membro', 'عضو'],
    ['role.institution', 'Institution', 'Institution', 'Institución', 'Instituição', 'المؤسسة'],
    ['dash.memberLead', 'Your inbox, the people you can write to, and compose stay on this workspace.', 'Votre boîte, vos contacts et la rédaction restent dans cet espace.', 'Su bandeja, sus contactos y la redacción siguen en este espacio.', 'A sua caixa, os contactos e a redação ficam neste espaço.', 'صندوقك والأشخاص والكتابة تبقى في مساحة العمل هذه.'],
    ['dash.lead', 'Here is how {name} is doing: mail sent, replies, and what is left to set up.', 'Voici où en est {name} : envois, réponses et ce qu’il reste à préparer.', 'Así va {name}: correos enviados, respuestas y lo que falta por preparar.', 'Eis como está {name}: envios, respostas e o que falta preparar.', 'هكذا حال {name}: البريد المرسل والردود وما تبقى إعداده.'],
    ['dash.noPlan', 'No plan yet', 'Pas encore de forfait', 'Aún sin plan', 'Ainda sem plano', 'لا توجد خطة بعد'],
    ['dash.plan', '{plan} plan', 'Forfait {plan}', 'Plan {plan}', 'Plano {plan}', 'خطة {plan}'],
    ['dash.compose', 'Compose mail', 'Rédiger', 'Redactar', 'Escrever', 'إنشاء بريد'],
    ['dash.trial', 'Start free trial', 'Essai gratuit', 'Prueba gratis', 'Teste grátis', 'ابدأ التجربة'],
    ['dash.choosePlan', 'Choose a plan', 'Choisir un forfait', 'Elegir un plan', 'Escolher um plano', 'اختر خطة'],
    ['dash.import', 'Import contacts', 'Importer des contacts', 'Importar contactos', 'Importar contactos', 'استيراد جهات الاتصال'],
    ['dash.delivered', 'Mails delivered', 'Messages livrés', 'Correos entregados', 'Mensagens entregues', 'الرسائل المسلّمة'],
    ['dash.openRate', 'Open rate', 'Taux d’ouverture', 'Tasa de apertura', 'Taxa de abertura', 'معدل الفتح'],
    ['dash.clickRate', 'Click rate', 'Taux de clic', 'Tasa de clics', 'Taxa de cliques', 'معدل النقر'],
    ['dash.replyRate', 'Reply rate', 'Taux de réponse', 'Tasa de respuesta', 'Taxa de resposta', 'معدل الرد'],
    ['dash.bounceRate', 'Bounce rate', 'Taux de rejet', 'Tasa de rebote', 'Taxa de devolução', 'معدل الارتداد'],
    ['dash.contacts', 'Contacts', 'Contacts', 'Contactos', 'Contactos', 'جهات الاتصال'],
    ['dash.segments', 'Segments', 'Segments', 'Segmentos', 'Segmentos', 'الشرائح'],
    ['dash.templates', 'Templates', 'Modèles', 'Plantillas', 'Modelos', 'القوالب'],
    ['dash.events', 'Events', 'Événements', 'Eventos', 'Eventos', 'الفعاليات'],
    ['dash.campaigns', 'Campaigns', 'Campagnes', 'Campañas', 'Campanhas', 'الحملات'],
    ['dash.replies', 'Replies', 'Réponses', 'Respuestas', 'Respostas', 'الردود'],
    ['dash.recent', 'Recent campaigns', 'Campagnes récentes', 'Campañas recientes', 'Campanhas recentes', 'الحملات الأخيرة'],
    ['dash.allReports', 'All reports', 'Tous les rapports', 'Todos los informes', 'Todos os relatórios', 'كل التقارير'],
    ['dash.subject', 'Subject', 'Objet', 'Asunto', 'Assunto', 'الموضوع'],
    ['dash.sent', 'Sent', 'Envoyés', 'Enviados', 'Enviados', 'أُرسل'],
    ['dash.opens', 'Opens', 'Ouvertures', 'Aperturas', 'Aberturas', 'الفتح'],
    ['dash.clicks', 'Clicks', 'Clics', 'Clics', 'Cliques', 'النقر'],
    ['dash.date', 'Date', 'Date', 'Fecha', 'Data', 'التاريخ'],
    ['dash.subscription', 'Subscription', 'Abonnement', 'Suscripción', 'Subscrição', 'الاشتراك'],
    ['dash.quick', 'Quick actions', 'Actions rapides', 'Acciones rápidas', 'Ações rápidas', 'إجراءات سريعة'],
    ['dash.write', 'Write the next internal or external mail.', 'Rédigez le prochain message interne ou externe.', 'Escriba el próximo correo interno o externo.', 'Escreva a próxima mensagem interna ou externa.', 'اكتب الرسالة الداخلية أو الخارجية التالية.'],
    ['dash.writeMember', 'Write from your own mailbox.', 'Écrivez depuis votre boîte.', 'Escriba desde su buzón.', 'Escreva a partir da sua caixa.', 'اكتب من صندوقك.'],
    ['dash.threads', 'Threads that came back.', 'Fils de discussion reçus.', 'Hilos que volvieron.', 'Conversas que voltaram.', 'المحادثات التي عادت.'],
    ['dash.findColleague', 'Find a colleague to include.', 'Trouvez un collègue à inclure.', 'Busque un colega para incluir.', 'Encontre um colega para incluir.', 'ابحث عن زميل لإضافته.'],
    ['dash.yourSignin', 'Your sign-in.', 'Votre connexion.', 'Su acceso.', 'O seu acesso.', 'تسجيل دخولك.'],
    ['dash.addPeople', 'Add employees or external people.', 'Ajoutez des employés ou des contacts externes.', 'Añada empleados o contactos externos.', 'Adicione funcionários ou contactos externos.', 'أضف موظفين أو جهات خارجية.'],
    ['dash.readReplies', 'Read replies in one thread list.', 'Lisez les réponses dans une seule liste.', 'Lea las respuestas en una sola lista.', 'Leia as respostas numa só lista.', 'اقرأ الردود في قائمة واحدة.'],
    ['dash.metrics', 'Opens, clicks, replies, and bounces.', 'Ouvertures, clics, réponses et rebonds.', 'Aperturas, clics, respuestas y rebotes.', 'Aberturas, cliques, respostas e devoluções.', 'الفتح والنقر والرد والارتداد.'],
    ['dash.manageTeam', 'Add people, set roles, turn accounts off.', 'Ajoutez des personnes, des rôles, ou désactivez un compte.', 'Añada personas, roles o desactive cuentas.', 'Adicione pessoas, defina funções ou desative contas.', 'أضف أشخاصاً وحدد الأدوار أو عطّل الحسابات.'],
    ['dash.planRenew', 'Plan, renewal, and monthly allowance.', 'Forfait, renouvellement et quota mensuel.', 'Plan, renovación y cupo mensual.', 'Plano, renovação e quota mensal.', 'الخطة والتجديد والحصة الشهرية.'],
    ['dash.sendsMonth', 'Sends this month', 'Envois ce mois-ci', 'Envíos este mes', 'Envios este mês', 'الإرسالات هذا الشهر'],
    ['dash.keepSub', 'Keep the subscription active', 'Gardez l’abonnement actif', 'Mantenga la suscripción activa', 'Mantenha a subscrição ativa', 'أبقِ الاشتراك نشطاً'],
    ['dash.connectMail', 'Connect the mailbox and authenticate the sending domain', 'Connectez la boîte et authentifiez le domaine', 'Conecte el buzón y autentique el dominio', 'Ligue a caixa e autentique o domínio', 'اربط الصندوق ووثّق نطاق الإرسال'],
    ['dash.importFirst', 'Import the first employees or external contacts', 'Importez les premiers employés ou contacts', 'Importe los primeros empleados o contactos', 'Importe os primeiros funcionários ou contactos', 'استورد أول الموظفين أو جهات الاتصال'],
    ['dash.saveTemplate', 'Save a template you can send again', 'Enregistrez un modèle à renvoyer', 'Guarde una plantilla para reenviar', 'Guarde um modelo para reenviar', 'احفظ قالباً لإعادة الإرسال'],
    ['dash.sendTest', 'Send a test, then the first real mail', 'Envoyez un test, puis le premier vrai message', 'Envíe una prueba y luego el primer correo', 'Envie um teste e depois a primeira mensagem', 'أرسل اختباراً ثم الرسالة الأولى'],
    ['dash.setupProgress', '{done} of {total} done', '{done} sur {total} terminés', '{done} de {total} listos', '{done} de {total} concluídos', '{done} من {total} مكتملة'],
    ['dash.latest', 'Latest replies', 'Dernières réponses', 'Últimas respuestas', 'Últimas respostas', 'أحدث الردود'],
    ['dash.setup', 'First-time setup', 'Première configuration', 'Configuración inicial', 'Configuração inicial', 'الإعداد الأول'],
    ['dash.greeting.morning', 'Good morning', 'Bonjour', 'Buenos días', 'Bom dia', 'صباح الخير'],
    ['dash.greeting.afternoon', 'Good afternoon', 'Bon après-midi', 'Buenas tardes', 'Boa tarde', 'مساء الخير'],
    ['dash.greeting.evening', 'Good evening', 'Bonsoir', 'Buenas noches', 'Boa noite', 'مساء الخير'],
    ['set.profile', 'Organization profile', 'Profil de l’organisation', 'Perfil de la organización', 'Perfil da organização', 'ملف المؤسسة'],
    ['set.sender', 'Sender identity', 'Identité d’envoi', 'Identidad del remitente', 'Identidade do remetente', 'هوية المرسل'],
    ['set.domain', 'Domain and deliverability', 'Domaine et délivrabilité', 'Dominio y entregabilidad', 'Domínio e entregabilidade', 'النطاق وقابلية التسليم'],
    ['set.relay', 'Platform mail relay', 'Relais de la plateforme', 'Relay de la plataforma', 'Relay da plataforma', 'مرحّل المنصة'],
    ['set.track', 'Open and click tracking', 'Suivi des ouvertures et clics', 'Seguimiento de aperturas y clics', 'Rastreio de aberturas e cliques', 'تتبع الفتح والنقر'],
    ['set.team', 'Team and billing', 'Équipe et facturation', 'Equipo y facturación', 'Equipa e faturação', 'الفريق والفوترة'],
    ['set.you', 'Your profile', 'Votre profil', 'Su perfil', 'O seu perfil', 'ملفك'],
    ['set.password', 'Sign-in and password', 'Connexion et mot de passe', 'Acceso y contraseña', 'Acesso e palavra-passe', 'تسجيل الدخول وكلمة المرور'],
    ['set.tab.organization', 'Organization', 'Organisation', 'Organización', 'Organização', 'المؤسسة'],
    ['set.tab.sender', 'Email & sending', 'E-mail et envoi', 'Correo y envío', 'E-mail e envio', 'البريد والإرسال'],
    ['set.tab.domain', 'Domain and deliverability', 'Domaine et délivrabilité', 'Dominio y entregabilidad', 'Domínio e entregabilidade', 'النطاق وقابلية التسليم'],
    ['set.tab.domains', 'Domain', 'Domaine', 'Dominio', 'Domínio', 'النطاق'],
    ['set.tab.relay', 'Platform mail relay', 'Relais de la plateforme', 'Relay de la plataforma', 'Relay da plataforma', 'مرحّل المنصة'],
    ['set.tab.track', 'Open tracking', 'Suivi des ouvertures', 'Seguimiento de aperturas', 'Rastreio de aberturas', 'تتبع الفتح'],
    ['set.tab.team', 'Team and billing', 'Équipe et facturation', 'Equipo y facturación', 'Equipa e faturação', 'الفريق والفوترة'],
    ['set.tab.teamAccess', 'Team & access', 'Équipe et accès', 'Equipo y acceso', 'Equipa e acesso', 'الفريق والوصول'],
    ['set.tab.contacts', 'Contacts & directory', 'Contacts et annuaire', 'Contactos y directorio', 'Contactos e diretório', 'جهات الاتصال والدليل'],
    ['set.tab.audiences', 'Audiences', 'Audiences', 'Audiencias', 'Públicos', 'الجماهير'],
    ['set.tab.campaigns', 'Campaigns', 'Campagnes', 'Campañas', 'Campanhas', 'الحملات'],
    ['set.tab.branding', 'Templates & branding', 'Modèles et image', 'Plantillas y marca', 'Modelos e marca', 'القوالب والهوية'],
    ['set.tab.notify', 'Notifications', 'Notifications', 'Notificaciones', 'Notificações', 'الإشعارات'],
    ['set.tab.reports', 'Reports & analytics', 'Rapports et analytique', 'Informes y analítica', 'Relatórios e análise', 'التقارير والتحليلات'],
    ['set.tab.billing', 'Subscription & billing', 'Abonnement et facturation', 'Suscripción y facturación', 'Subscrição e faturação', 'الاشتراك والفوترة'],
    ['set.tab.privacy', 'Data & privacy', 'Données et confidentialité', 'Datos y privacidad', 'Dados e privacidade', 'البيانات والخصوصية'],
    ['set.tab.integrations', 'Integrations', 'Intégrations', 'Integraciones', 'Integrações', 'التكاملات'],
    ['set.tab.api', 'API & developer', 'API et développeur', 'API y desarrollador', 'API e programador', 'واجهة البرمجة والمطوّر'],
    ['set.tab.support', 'Support', 'Assistance', 'Soporte', 'Suporte', 'الدعم'],
    ['set.tab.you', 'Your profile', 'Votre profil', 'Su perfil', 'O seu perfil', 'ملفك'],
    ['set.tab.password', 'Sign-in and password', 'Connexion et mot de passe', 'Acceso y contraseña', 'Acesso e palavra-passe', 'تسجيل الدخول وكلمة المرور'],
    ['set.tab.security', 'Security', 'Sécurité', 'Seguridad', 'Segurança', 'الأمان'],
    ['help.kicker', 'Help & support', 'Aide et assistance', 'Ayuda y soporte', 'Ajuda e suporte', 'المساعدة والدعم'],
    ['help.title', 'Help yourself first', 'Commencez par vous aider', 'Ayúdese primero', 'Ajude-se primeiro', 'ابدأ بمساعدة نفسك'],
    ['help.lead', 'Guides, system status, what\'s new, and support access.', 'Guides, état du système, nouveautés et accès support.', 'Guías, estado del sistema, novedades y acceso de soporte.', 'Guias, estado do sistema, novidades e acesso de suporte.', 'أدلة وحالة النظام والمستجدات ووصول الدعم.'],
    ['help.ask', 'Ask support', 'Demander de l’aide', 'Pedir soporte', 'Pedir suporte', 'اطلب الدعم'],
    ['help.refresh', 'Refresh', 'Actualiser', 'Actualizar', 'Atualizar', 'تحديث'],
    ['help.status', 'System status', 'État du système', 'Estado del sistema', 'Estado do sistema', 'حالة النظام'],
    ['help.started', 'Getting started', 'Pour commencer', 'Primeros pasos', 'Começar', 'البداية'],
    ['help.whatsNew', 'What\'s new', 'Nouveautés', 'Novedades', 'Novidades', 'ما الجديد'],
    ['help.updates', 'Product updates', 'Mises à jour', 'Actualizaciones', 'Atualizações', 'تحديثات المنتج'],
    ['help.center', 'Help center', 'Centre d’aide', 'Centro de ayuda', 'Centro de ajuda', 'مركز المساعدة'],
    ['help.guides', 'Short guides', 'Guides courts', 'Guías breves', 'Guias curtos', 'أدلة قصيرة'],
    ['help.access', 'Support access', 'Accès support', 'Acceso de soporte', 'Acesso de suporte', 'وصول الدعم'],
    ['help.access.hint', 'Support never keeps a permanent key. They request scopes and a time limit. An owner or admin approves, watches, and can revoke.', 'Le support ne garde jamais de clé permanente. Ils demandent des portées et une durée. Un propriétaire ou admin approuve, surveille et peut révoquer.', 'El soporte nunca guarda una clave permanente. Piden ámbitos y un límite de tiempo. Un propietario o admin aprueba, vigila y puede revocar.', 'O suporte nunca guarda uma chave permanente. Pedem âmbitos e um limite de tempo. Um proprietário ou admin aprova, observa e pode revogar.', 'الدعم لا يحتفظ بمفتاح دائم. يطلبون نطاقاً ومدة. المالك أو المدير يوافق ويراقب ويمكنه الإلغاء.'],
    ['help.contact', 'Contact support', 'Contacter le support', 'Contactar soporte', 'Contactar suporte', 'اتصل بالدعم'],
    ['help.contact.hint', 'Write from the floating chat on any page, or open it here. Replies appear in the same thread.', 'Écrivez depuis le chat flottant ou ouvrez-le ici. Les réponses arrivent dans le même fil.', 'Escriba desde el chat flotante o ábralo aquí. Las respuestas aparecen en el mismo hilo.', 'Escreva no chat flutuante ou abra-o aqui. As respostas aparecem no mesmo fio.', 'اكتب من الدردشة العائمة أو افتحها هنا. الردود تظهر في نفس المحادثة.'],
    ['help.audit.who', 'Owners and admins', 'Propriétaires et admins', 'Propietarios y admins', 'Proprietários e admins', 'الملاك والمديرون'],
    ['help.audit.hint', 'Sign-ins, team changes, settings, campaigns, and support visits. Passwords are never written here.', 'Connexions, changements d’équipe, réglages, campagnes et visites support. Les mots de passe ne sont jamais écrits ici.', 'Accesos, cambios de equipo, ajustes, campañas y visitas de soporte. Las contraseñas nunca se escriben aquí.', 'Acessos, alterações de equipa, definições, campanhas e visitas de suporte. As palavras-passe nunca são escritas aqui.', 'تسجيلات الدخول وتغييرات الفريق والإعدادات والحملات وزيارات الدعم. كلمات المرور لا تُكتب هنا أبداً.'],
    ['help.openChat', 'Open support chat', 'Ouvrir le chat', 'Abrir el chat', 'Abrir o chat', 'افتح دردشة الدعم'],
    ['help.publicStatus', 'Public status page', 'Page d’état publique', 'Página de estado pública', 'Página de estado pública', 'صفحة الحالة العامة'],
    ['help.audit', 'Organization audit log', 'Journal d’audit', 'Registro de auditoría', 'Registo de auditoria', 'سجل تدقيق المؤسسة'],
    ['help.status.operational', 'Operational', 'Opérationnel', 'Operativo', 'Operacional', 'يعمل'],
    ['help.status.degraded', 'Degraded', 'Dégradé', 'Degradado', 'Degradado', 'متدهور'],
    ['help.status.maintenance', 'Maintenance', 'Maintenance', 'Mantenimiento', 'Manutenção', 'صيانة'],
    ['help.status.unknown', 'Unknown', 'Inconnu', 'Desconocido', 'Desconhecido', 'غير معروف'],
    ['help.status.checked', 'Checked {when}.', 'Vérifié {when}.', 'Comprobado {when}.', 'Verificado {when}.', 'تم الفحص {when}.'],
    ['help.started.ready', '{done} / {total} ready', '{done} / {total} prêts', '{done} / {total} listos', '{done} / {total} prontos', '{done} / {total} جاهز'],
    ['help.releases.empty', 'No release notes yet.', 'Pas encore de notes de version.', 'Aún no hay notas de versión.', 'Ainda sem notas de versão.', 'لا توجد ملاحظات إصدار بعد.'],
    ['help.alert.open', 'Open', 'Ouvrir', 'Abrir', 'Abrir', 'فتح'],
    ['help.access.open', 'Session open', 'Session ouverte', 'Sesión abierta', 'Sessão aberta', 'الجلسة مفتوحة'],
    ['help.access.waiting', 'Waiting for approval', 'En attente d’approbation', 'Esperando aprobación', 'A aguardar aprovação', 'في انتظار الموافقة'],
    ['help.access.none', 'No active session', 'Aucune session active', 'Sin sesión activa', 'Sem sessão ativa', 'لا توجد جلسة نشطة'],
    ['help.access.idle', 'There is no open support session. If Tech Hub Africa needs to look inside, they will ask first.', 'Aucune session support ouverte. S’ils doivent entrer, ils demanderont d’abord.', 'No hay sesión de soporte. Si necesitan entrar, pedirán permiso primero.', 'Não há sessão de suporte. Se precisarem entrar, pedem primeiro.', 'لا توجد جلسة دعم مفتوحة. إن احتاجوا الدخول فسيطلبون أولاً.'],
    ['help.access.grant', 'Grant temporary access', 'Accorder un accès temporaire', 'Conceder acceso temporal', 'Conceder acesso temporário', 'منح وصول مؤقت'],
    ['help.access.duration', 'Duration', 'Durée', 'Duración', 'Duração', 'المدة'],
    ['help.access.grantBtn', 'Grant support access', 'Accorder l’accès support', 'Conceder acceso de soporte', 'Conceder acesso de suporte', 'منح وصول الدعم'],
    ['help.access.requesting', '{agent} is requesting access', '{agent} demande l’accès', '{agent} solicita acceso', '{agent} pede acesso', '{agent} يطلب الوصول'],
    ['help.access.scopes', 'Scopes: {scopes} · {minutes} minutes', 'Portées : {scopes} · {minutes} minutes', 'Ámbitos: {scopes} · {minutes} minutos', 'Âmbitos: {scopes} · {minutes} minutos', 'النطاقات: {scopes} · {minutes} دقيقة'],
    ['help.access.approve', 'Allow for {minutes} minutes', 'Autoriser {minutes} minutes', 'Permitir {minutes} minutos', 'Permitir {minutes} minutos', 'السماح لمدة {minutes} دقيقة'],
    ['help.access.deny', 'Deny', 'Refuser', 'Denegar', 'Negar', 'رفض'],
    ['help.access.needAdmin', 'An owner or admin must approve this request.', 'Un propriétaire ou admin doit approuver.', 'Un propietario o admin debe aprobar.', 'Um proprietário ou admin deve aprovar.', 'يجب أن يوافق المالك أو المدير.'],
    ['help.access.active', 'Campaign Studio Support is in your workspace', 'Le support est dans votre espace', 'El soporte está en su espacio', 'O suporte está no seu espaço', 'دعم Campaign Studio في مساحتك'],
    ['help.access.agent', 'Agent: {agent}', 'Agent : {agent}', 'Agente: {agent}', 'Agente: {agent}', 'الوكيل: {agent}'],
    ['help.access.expires', 'Access: {scopes} · expires in about {minutes} minute(s)', 'Accès : {scopes} · expire dans environ {minutes} min', 'Acceso: {scopes} · caduca en unos {minutes} min', 'Acesso: {scopes} · expira em cerca de {minutes} min', 'الوصول: {scopes} · ينتهي خلال نحو {minutes} دقيقة'],
    ['help.access.revoke', 'Revoke access', 'Révoquer l’accès', 'Revocar acceso', 'Revogar acesso', 'إلغاء الوصول'],
    ['help.support.none', 'No open ticket', 'Aucun ticket ouvert', 'Sin ticket abierto', 'Sem ticket aberto', 'لا توجد تذكرة مفتوحة'],
    ['help.support.empty', 'No messages yet. Open the chat when you need a human specialist.', 'Pas encore de messages. Ouvrez le chat si besoin.', 'Aún no hay mensajes. Abra el chat si necesita ayuda.', 'Ainda sem mensagens. Abra o chat se precisar.', 'لا رسائل بعد. افتح الدردشة عند الحاجة.'],
    ['help.support.request', 'Support request', 'Demande de support', 'Solicitud de soporte', 'Pedido de suporte', 'طلب دعم'],
    ['help.unread', '{count} unread', '{count} non lus', '{count} sin leer', '{count} não lidos', '{count} غير مقروء'],
    ['help.started.plan', 'Subscription is active', 'L’abonnement est actif', 'La suscripción está activa', 'A subscrição está ativa', 'الاشتراك نشط'],
    ['help.started.mail', 'Sender is ready', 'L’expéditeur est prêt', 'El remitente está listo', 'O remetente está pronto', 'المرسل جاهز'],
    ['help.started.domain', 'Sending domain is verified', 'Le domaine d’envoi est vérifié', 'El dominio de envío está verificado', 'O domínio de envio está verificado', 'نطاق الإرسال موثّق'],
    ['help.started.people', 'People or an audience exist', 'Des personnes ou une audience existent', 'Hay personas o una audiencia', 'Existem pessoas ou um público', 'يوجد أشخاص أو جمهور'],
    ['help.started.template', 'A template is saved', 'Un modèle est enregistré', 'Hay una plantilla guardada', 'Há um modelo guardado', 'هناك قالب محفوظ'],
    ['help.started.sent', 'A campaign has been sent', 'Une campagne a été envoyée', 'Se ha enviado una campaña', 'Foi enviada uma campanha', 'تم إرسال حملة'],
    ['set.platformKicker', 'Platform settings', 'Réglages plateforme', 'Ajustes de la plataforma', 'Definições da plataforma', 'إعدادات المنصة'],
    ['set.platformLead', 'The shared mail relay, tracking, the platform workspace profile, and your own account.', 'Le relais partagé, le suivi, le profil de la plateforme et votre compte.', 'El relay compartido, el seguimiento, el perfil de la plataforma y su cuenta.', 'O relay partilhado, o rastreio, o perfil da plataforma e a sua conta.', 'المرحّل المشترك والتتبع وملف المنصة وحسابك.'],
    ['set.viewingLead', 'You are viewing this institution as the platform admin. Changes apply to this institution only.', 'Vous consultez cette institution en tant qu’admin plateforme. Les changements ne concernent qu’elle.', 'Está viendo esta institución como admin de la plataforma. Los cambios solo le afectan a ella.', 'Está a ver esta instituição como admin da plataforma. As alterações aplicam-se só a ela.', 'تشاهد هذه المؤسسة كمدير للمنصة. التغييرات تخصها وحدها.'],
    ['set.institutionKicker', 'Institution settings', 'Réglages de l’institution', 'Ajustes de la institución', 'Definições da instituição', 'إعدادات المؤسسة'],
    ['set.yourSettings', 'Your settings', 'Vos réglages', 'Sus ajustes', 'As suas definições', 'إعداداتك'],
    ['set.memberLead', 'Your profile, language, and sign-in.', 'Votre profil, la langue et la connexion.', 'Su perfil, el idioma y el acceso.', 'O seu perfil, o idioma e o acesso.', 'ملفك واللغة وتسجيل الدخول.'],
    ['dir.filterAll', 'Everyone in this list', 'Tout le monde dans cette liste', 'Todos en esta lista', 'Todos nesta lista', 'الجميع في هذه القائمة'],
    ['dir.filterUnsub', 'Unsubscribed only', 'Désabonnés seulement', 'Solo bajas', 'Só cancelados', 'الملغى اشتراكهم فقط'],
    ['dir.filterInternal', 'Internal employees', 'Employés internes', 'Empleados internos', 'Colaboradores internos', 'الموظفون الداخليون'],
    ['dir.filterExternal', 'External contacts', 'Contacts externes', 'Contactos externos', 'Contactos externos', 'جهات الاتصال الخارجية'],
    ['dir.filterNoStatus', 'No relationship set', 'Aucune relation définie', 'Sin relación definida', 'Sem relação definida', 'لا توجد علاقة محددة'],
    ['support.title', 'Ask the platform team', 'Écrire à l’équipe', 'Escribir al equipo', 'Falar com a equipa', 'راسل فريق المنصة'],
    ['support.placeholder', 'Describe what you are trying to do…', 'Décrivez ce que vous voulez faire…', 'Describa lo que intenta hacer…', 'Descreva o que está a tentar fazer…', 'صف ما تحاول القيام به…'],
    ['support.send', 'Send', 'Envoyer', 'Enviar', 'Enviar', 'إرسال'],
    ['support.empty', 'No messages yet. Tell us what you need and a platform admin will reply here.', 'Aucun message. Dites-nous ce qu’il vous faut, un admin répondra ici.', 'Aún no hay mensajes. Cuéntenos qué necesita y un admin responderá aquí.', 'Ainda sem mensagens. Diga o que precisa e um admin responde aqui.', 'لا رسائل بعد. أخبرنا بما تحتاجه وسيرد مدير المنصة هنا.'],
    ['support.status', 'Replies in this chat', 'Réponses dans ce chat', 'Respuestas en este chat', 'Respostas neste chat', 'الردود في هذه الدردشة'],
    ['support.inbox', 'Support inbox', 'Boîte d’assistance', 'Bandeja de ayuda', 'Caixa de apoio', 'صندوق الدعم'],
    ['land.tick.trial', '14-day free trial', 'Essai gratuit 14 jours', 'Prueba gratis 14 días', 'Teste grátis 14 dias', 'تجربة مجانية ١٤ يوماً'],
    ['land.tick.card', 'No card needed', 'Sans carte', 'Sin tarjeta', 'Sem cartão', 'بدون بطاقة'],
    ['land.tick.isolated', 'Each institution stays isolated', 'Chaque institution reste isolée', 'Cada institución queda aislada', 'Cada instituição fica isolada', 'كل مؤسسة تبقى منفصلة'],
    ['land.tick.chat', 'Platform team on chat', 'Équipe plateforme par chat', 'Equipo de la plataforma por chat', 'Equipa da plataforma no chat', 'فريق المنصة في الدردشة'],
    ['land.tick.auth', 'SPF, DKIM, and DMARC', 'SPF, DKIM et DMARC', 'SPF, DKIM y DMARC', 'SPF, DKIM e DMARC', 'SPF وDKIM وDMARC'],
    ['land.nav.pricing', 'Pricing', 'Tarifs', 'Precios', 'Preços', 'الأسعار'],
    ['land.nav.product', 'Product', 'Produit', 'Producto', 'Produto', 'المنتج'],
    ['land.nav.solutions', 'Solutions', 'Solutions', 'Soluciones', 'Soluções', 'الحلول'],
    ['land.nav.developers', 'Developers', 'Développeurs', 'Desarrolladores', 'Programadores', 'المطورون'],
    ['land.nav.resources', 'Resources', 'Ressources', 'Recursos', 'Recursos', 'الموارد'],
    ['land.nav.security', 'Security', 'Sécurité', 'Seguridad', 'Segurança', 'الأمان'],
    ['land.nav.audiences', 'Two audiences', 'Deux publics', 'Dos audiencias', 'Dois públicos', 'جمهوران'],
    ['land.nav.audiencesHint', 'Employees and external contacts', 'Employés et contacts externes', 'Empleados y contactos externos', 'Colaboradores e contactos externos', 'الموظفون وجهات الاتصال الخارجية'],
    ['land.nav.composer', 'Composer and templates', 'Rédaction et modèles', 'Redactor y plantillas', 'Editor e modelos', 'المحرر والقوالب'],
    ['land.nav.composerHint', 'Write, save, and send again', 'Écrire, enregistrer, renvoyer', 'Escribir, guardar y reenviar', 'Escrever, guardar e reenviar', 'اكتب واحفظ وأعد الإرسال'],
    ['land.nav.replies', 'Replies', 'Réponses', 'Respuestas', 'Respostas', 'الردود'],
    ['land.nav.repliesHint', 'Threads come back to the team', 'Les fils reviennent à l’équipe', 'Los hilos vuelven al equipo', 'As conversas voltam à equipa', 'المحادثات تعود إلى الفريق'],
    ['land.nav.insights', 'Insights', 'Statistiques', 'Informes', 'Relatórios', 'التقارير'],
    ['land.nav.insightsHint', 'Opens, clicks, and bounces', 'Ouvertures, clics et rebonds', 'Aperturas, clics y rebotes', 'Aberturas, cliques e devoluções', 'الفتح والنقر والارتداد'],
    ['land.nav.employees', 'Employees', 'Employés', 'Empleados', 'Colaboradores', 'الموظفون'],
    ['land.nav.employeesHint', 'Mail inside the institution', 'Courrier interne', 'Correo interno', 'Correio interno', 'البريد الداخلي'],
    ['land.nav.external', 'External contacts', 'Contacts externes', 'Contactos externos', 'Contactos externos', 'جهات خارجية'],
    ['land.nav.externalHint', 'Clients, partners, and leads', 'Clients, partenaires et prospects', 'Clientes, socios y contactos', 'Clientes, parceiros e contactos', 'العملاء والشركاء'],
    ['land.nav.trial', 'Free trial', 'Essai gratuit', 'Prueba gratis', 'Teste grátis', 'تجربة مجانية'],
    ['land.nav.trialHint', '14 days and 500 sends', '14 jours et 500 envois', '14 días y 500 envíos', '14 dias e 500 envios', '١٤ يوماً و٥٠٠ إرسال'],
    ['land.nav.docs', 'API notes', 'Notes API', 'Notas de API', 'Notas da API', 'ملاحظات الواجهة'],
    ['land.nav.docsHint', 'How sends and the library work', 'Envois et bibliothèque', 'Envíos y la biblioteca', 'Envios e a biblioteca', 'الإرسال والمكتبة'],
    ['land.nav.status', 'Status', 'État', 'Estado', 'Estado', 'الحالة'],
    ['land.nav.statusHint', 'Whether the studio is up', 'Le studio est-il en ligne', 'Si el estudio está en línea', 'Se o estúdio está no ar', 'هل الاستوديو يعمل'],
    ['land.nav.privacy', 'Privacy', 'Confidentialité', 'Privacidad', 'Privacidade', 'الخصوصية'],
    ['land.nav.privacyHint', 'How tenant data is kept', 'Données de chaque institution', 'Datos de cada institución', 'Dados de cada instituição', 'بيانات كل مؤسسة'],
    ['land.nav.questions', 'Questions', 'Questions', 'Preguntas', 'Perguntas', 'الأسئلة'],
    ['land.nav.questionsHint', 'Trial, domain, and plans', 'Essai, domaine et forfaits', 'Prueba, dominio y planes', 'Teste, domínio e planos', 'التجربة والنطاق والخطط'],
    ['land.nav.contact', 'Contact', 'Contact', 'Contacto', 'Contacto', 'اتصل بنا'],
    ['land.nav.contactHint', 'Write to the studio', 'Écrire au studio', 'Escribir al estudio', 'Escrever ao estúdio', 'راسل الاستوديو'],
    ['land.nav.begin', 'Get started', 'Commencer', 'Empezar', 'Começar', 'البداية'],
    ['land.nav.beginHint', 'From account to first letter', 'Du compte au premier message', 'De la cuenta al primer correo', 'Da conta à primeira mensagem', 'من الحساب إلى أول رسالة'],
    ['land.help', 'Help', 'Aide', 'Ayuda', 'Ajuda', 'مساعدة'],
    ['land.account', 'Account', 'Compte', 'Cuenta', 'Conta', 'الحساب'],
    ['land.dashboard', 'Your dashboard', 'Votre tableau', 'Su panel', 'O seu painel', 'لوحتك'],
    ['land.searchPlaceholder', 'Search the studio', 'Chercher dans le studio', 'Buscar en el estudio', 'Pesquisar no estúdio', 'ابحث في الاستوديو'],
    ['land.search', 'Search', 'Rechercher', 'Buscar', 'Pesquisar', 'بحث'],
    ['land.searchNote', '14-day free trial included with every plan', 'Essai de 14 jours inclus avec chaque forfait', 'Prueba de 14 días incluida en cada plan', 'Teste de 14 dias incluído em cada plano', 'تجربة ١٤ يوماً مع كل خطة'],
    ['land.searchNoteLine', 'included with every plan', 'inclus avec chaque forfait', 'incluida en cada plan', 'incluído em cada plano', 'مع كل خطة'],
    ['land.searchEmpty', 'Nothing matches that. Try pricing, security, or replies.', 'Aucun résultat. Essayez tarifs, sécurité ou réponses.', 'Nada coincide. Pruebe precios, seguridad o respuestas.', 'Nada encontrado. Tente preços, segurança ou respostas.', 'لا توجد نتيجة. جرّب الأسعار أو الأمان أو الردود.'],
    ['land.searchEmail', 'Start a trial with this email', 'Commencer l’essai avec cet e-mail', 'Empezar la prueba con este correo', 'Começar o teste com este e-mail', 'ابدأ التجربة بهذا البريد'],
    ['land.heroEyebrow', 'Nkabom by Tech Hub Africa', 'Nkabom par Tech Hub Africa', 'Nkabom de Tech Hub Africa', 'Nkabom da Tech Hub Africa', 'Nkabom من Tech Hub Africa'],
    ['land.openStudio', 'Open studio', 'Ouvrir le studio', 'Abrir el estudio', 'Abrir o estúdio', 'افتح الاستوديو'],
    ['land.scrollCue', 'Scroll to explore', 'Défiler pour explorer', 'Desplázate para explorar', 'Role para explorar', 'مرر للاستكشاف'],
    ['land.stageWorkspace', 'Private workspace', 'Espace privé', 'Espacio privado', 'Espaço privado', 'مساحة خاصة'],
    ['land.stageOverview', 'Overview', 'Aperçu', 'Resumen', 'Visão geral', 'نظرة عامة'],
    ['land.stageOwner', 'Institution', 'Institution', 'Institución', 'Instituição', 'المؤسسة'],
    ['land.stageMonth', 'This month', 'Ce mois-ci', 'Este mes', 'Este mês', 'هذا الشهر'],
    ['land.stageSends', 'Sends', 'Envois', 'Envíos', 'Envios', 'الإرسال'],
    ['land.heroBefore', 'One platform.', 'Une plateforme.', 'Una plataforma.', 'Uma plataforma.', 'منصة واحدة.'],
    ['land.heroAccent', 'Every relationship.', 'Chaque relation.', 'Cada relación.', 'Cada relação.', 'كل علاقة.'],
    ['land.heroLead', 'Contacts, messages, feedback, and mobile money in one timeline, so follow-ups are not lost between tools.', 'Contacts, messages, retours et mobile money sur une seule chronologie.', 'Contactos, mensajes, opiniones y dinero móvil en una sola cronología.', 'Contactos, mensagens, feedback e dinheiro móvel numa só cronologia.', 'جهات الاتصال والرسائل والملاحظات وأموال الهاتف في جدول واحد.'],
    ['land.heroTrial', 'Start free trial', 'Commencer l’essai', 'Empezar la prueba', 'Começar o teste', 'ابدأ التجربة'],
    ['land.heroDemo', 'Book a demo', 'Réserver une démo', 'Reservar una demo', 'Marcar uma demo', 'احجز عرضاً'],
    ['land.stageLetter', 'Letter', 'Lettre', 'Carta', 'Carta', 'رسالة'],
    ['land.stageTo', 'To', 'À', 'Para', 'Para', 'إلى'],
    ['land.stageSubject', 'Staff briefing for this term', 'Note interne du trimestre', 'Aviso interno del trimestre', 'Aviso interno do trimestre', 'إحاطة الفريق لهذا الفصل'],
    ['land.stageOpens', 'Opens', 'Ouvertures', 'Aperturas', 'Aberturas', 'مرات الفتح'],
    ['land.stageSend', 'Send', 'Envoyer', 'Enviar', 'Enviar', 'إرسال'],
    ['land.trust1', '14-day free trial', 'Essai de 14 jours', 'Prueba de 14 días', 'Teste de 14 dias', 'تجربة ١٤ يوماً'],
    ['land.trust2', 'No card', 'Sans carte', 'Sin tarjeta', 'Sem cartão', 'بدون بطاقة'],
    ['land.trust3', '500 trial sends', '500 envois d’essai', '500 envíos de prueba', '500 envios de teste', '٥٠٠ إرسال تجريبي'],
    ['land.title', 'Campaign Studio | For institutions', 'Campaign Studio | Pour les institutions', 'Campaign Studio | Para instituciones', 'Campaign Studio | Para instituições', 'Campaign Studio | للمؤسسات']
];

const STUDIO_LOCALES = [
    { code: 'en', name: 'English', flag: '🇬🇧', dir: 'ltr' },
    { code: 'fr', name: 'Français', flag: '🇫🇷', dir: 'ltr' },
    { code: 'es', name: 'Español', flag: '🇪🇸', dir: 'ltr' },
    { code: 'pt', name: 'Português', flag: '🇵🇹', dir: 'ltr' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪', dir: 'ltr' },
    { code: 'it', name: 'Italiano', flag: '🇮🇹', dir: 'ltr' },
    { code: 'nl', name: 'Nederlands', flag: '🇳🇱', dir: 'ltr' },
    { code: 'pl', name: 'Polski', flag: '🇵🇱', dir: 'ltr' },
    { code: 'ru', name: 'Русский', flag: '🇷🇺', dir: 'ltr' },
    { code: 'tr', name: 'Türkçe', flag: '🇹🇷', dir: 'ltr' },
    { code: 'ar', name: 'العربية', flag: '🇸🇦', dir: 'rtl' },
    { code: 'hi', name: 'हिन्दी', flag: '🇮🇳', dir: 'ltr' },
    { code: 'zh', name: '中文', flag: '🇨🇳', dir: 'ltr' },
    { code: 'ja', name: '日本語', flag: '🇯🇵', dir: 'ltr' },
    { code: 'ko', name: '한국어', flag: '🇰🇷', dir: 'ltr' },
    { code: 'sw', name: 'Kiswahili', flag: '🇰🇪', dir: 'ltr' },
    { code: 'ha', name: 'Hausa', flag: '🇳🇬', dir: 'ltr' },
    { code: 'id', name: 'Bahasa Indonesia', flag: '🇮🇩', dir: 'ltr' }
];

const STUDIO_STRINGS = (function buildStudioStrings() {
    const packs = { en: {}, fr: {}, es: {}, pt: {}, ar: {} };
    STUDIO_I18N_ROWS.forEach((row) => {
        const key = row[0];
        packs.en[key] = row[1];
        packs.fr[key] = row[2] || row[1];
        packs.es[key] = row[3] || row[1];
        packs.pt[key] = row[4] || row[1];
        packs.ar[key] = row[5] || row[1];
    });
    return packs;
}());

(function seedSearchNoteLine() {
    const line = {
        de: 'in jedem Tarif enthalten',
        it: 'incluso in ogni piano',
        nl: 'inbegrepen bij elk abonnement',
        pl: 'w każdym planie',
        ru: 'в каждом тарифе',
        tr: 'her plana dahil',
        hi: 'हर योजना में शामिल',
        zh: '包含在每个方案中',
        ja: 'すべてのプランに含まれます',
        ko: '모든 요금제에 포함',
        sw: 'imejumuishwa katika kila mpango',
        ha: 'ya kasance a kowane shiri',
        id: 'termasuk di setiap paket'
    };
    const packs = window.STUDIO_EXTRA_PHRASES;
    if (!packs) return;
    Object.keys(line).forEach((code) => {
        if (packs[code]) packs[code]['included with every plan'] = line[code];
    });
}());

function studioLocaleList() {
    return STUDIO_LOCALES;
}

function studioLocaleKnown(code) {
    return STUDIO_LOCALES.some((item) => item.code === code);
}

function currentStudioLocale() {
    try {
        const saved = localStorage.getItem('tha_locale') || 'en';
        return studioLocaleKnown(saved) ? saved : 'en';
    } catch {
        return 'en';
    }
}

function t(key, vars) {
    const locale = currentStudioLocale();
    const en = (STUDIO_STRINGS.en && STUDIO_STRINGS.en[key]) || key;
    let text = en;
    if (locale !== 'en') {
        const pack = STUDIO_STRINGS[locale];
        if (pack && pack[key]) text = pack[key];
        else {
            const extra = window.STUDIO_EXTRA_PHRASES && window.STUDIO_EXTRA_PHRASES[locale];
            if (extra && extra[en]) text = extra[en];
            else if (extra && extra[key]) text = extra[key];
            else if (typeof phraseRenderFor === 'function') text = phraseRenderFor(locale, en) || en;
        }
    }
    if (vars && typeof vars === 'object') {
        Object.keys(vars).forEach((name) => {
            text = text.split('{' + name + '}').join(String(vars[name]));
        });
    }
    return text;
}

function applyStudioLocale(root) {
    const host = root && root.querySelectorAll ? root : document;
    const locale = currentStudioLocale();
    const localeMeta = STUDIO_LOCALES.find((item) => item.code === locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = localeMeta && localeMeta.dir === 'rtl' ? 'rtl' : 'ltr';
    const scope = host.querySelectorAll ? host : document;
    scope.querySelectorAll('[data-i18n]').forEach((node) => {
        node.textContent = t(node.getAttribute('data-i18n'));
    });
    scope.querySelectorAll('[data-i18n-html]').forEach((node) => {
        node.innerHTML = t(node.getAttribute('data-i18n-html'));
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
        node.setAttribute('placeholder', t(node.getAttribute('data-i18n-placeholder')));
    });
    scope.querySelectorAll('[data-i18n-aria]').forEach((node) => {
        node.setAttribute('aria-label', t(node.getAttribute('data-i18n-aria')));
    });
    scope.querySelectorAll('[data-i18n-title]').forEach((node) => {
        node.setAttribute('title', t(node.getAttribute('data-i18n-title')));
    });
    scope.querySelectorAll('[data-i18n-value]').forEach((node) => {
        node.setAttribute('value', t(node.getAttribute('data-i18n-value')));
    });
    applyPhraseLocale(scope === document ? document.body : scope);
    document.querySelectorAll('.studio-locale select, .locale-select').forEach((select) => {
        if (select.value !== locale) select.value = locale;
    });
    if (typeof enhanceAllSelects === 'function') enhanceAllSelects(document);
    /* Pretty-select copies option labels; translate again after rebuild. */
    applyPhraseLocale(document.body);
}

function setStudioLocale(code, options) {
    options = options || {};
    const next = studioLocaleKnown(code) ? code : 'en';
    try {
        localStorage.setItem('tha_locale', next);
    } catch {
        /* Ignore private mode. */
    }
    // Rebuild chrome first so labels use t(), then synchronously translate the entire document with zero delay.
    if (typeof mountAppNav === 'function') mountAppNav();
    applyStudioLocale(document);
    if (!options.silent) {
        document.dispatchEvent(new CustomEvent('tha-locale', { detail: next }));
        applyStudioLocale(document);
        requestAnimationFrame(() => applyPhraseLocale(document.body));
    } else {
        requestAnimationFrame(() => applyPhraseLocale(document.body));
    }
}

window.addEventListener('storage', (event) => {
    if (event.key !== 'tha_locale' || !event.newValue) return;
    if (event.newValue === currentStudioLocale()) return;
    setStudioLocale(event.newValue);
});

const PHRASE_ORIGIN = new WeakMap();
const PHRASE_WRITTEN = new WeakMap();
const PHRASE_ATTRS = ['placeholder', 'aria-label', 'title', 'data-ask'];
const PHRASE_SKIP = 'script,style,noscript,textarea,code,pre,svg,canvas,[data-i18n],[data-i18n-skip],[contenteditable="true"]';
const EXTRA_LOWER_CACHE = Object.create(null);

function extraLowerMap(locale) {
    if (EXTRA_LOWER_CACHE[locale]) return EXTRA_LOWER_CACHE[locale];
    const map = Object.create(null);
    const extra = window.STUDIO_EXTRA_PHRASES && window.STUDIO_EXTRA_PHRASES[locale];
    if (extra) {
        const keys = Object.keys(extra);
        for (let i = 0; i < keys.length; i += 1) {
            const k = keys[i];
            const norm = phraseNormalize(k).toLowerCase();
            if (norm && !map[norm]) map[norm] = extra[k];
        }
    }
    EXTRA_LOWER_CACHE[locale] = map;
    return map;
}

/* Comprehensive real-time UI dictionary for all modern pages, Admin Console, Nkabom pillars, Settings, Payments & Mail Setup */
const STUDIO_SYSTEM_PHRASES = [
    // Nkabom 5 Pillars & Workspace Nav
    ['Know', 'Connaître', 'Conocer', 'Conhecer', 'اعرف'],
    ['Reach', 'Atteindre', 'Llegar', 'Alcançar', 'تواصل'],
    ['Listen', 'Écouter', 'Escuchar', 'Ouvir', 'استمع'],
    ['Get Paid', 'Encaisser', 'Cobrar', 'Receber', 'احصل على الدفع'],
    ['Grow', 'Grandir', 'Crecer', 'Crescer', 'انمُ'],
    ['Overview', 'Vue d’ensemble', 'Resumen', 'Visão geral', 'نظرة عامة'],
    ['Activity', 'Activité', 'Actividad', 'Atividade', 'النشاط'],
    ['Institutions', 'Institutions', 'Instituciones', 'Instituições', 'المؤسسات'],
    ['Users', 'Utilisateurs', 'Usuarios', 'Utilizadores', 'المستخدمون'],
    ['Plans & Billing', 'Forfaits et facturation', 'Planes y facturación', 'Planos e faturação', 'الخطط والفوترة'],
    ['Plans & Subscriptions', 'Forfaits et abonnements', 'Planes y suscripciones', 'Planos e subscrições', 'الخطط والاشتراكات'],
    ['Payment Methods', 'Moyens de paiement', 'Métodos de pago', 'Métodos de pagamento', 'طرق الدفع'],
    ['Email & SMTP', 'E-mail et SMTP', 'Correo y SMTP', 'E-mail e SMTP', 'البريد وSMTP'],
    ['Announcements', 'Annonces', 'Anuncios', 'Anúncios', 'الإعلانات'],
    ['Security', 'Sécurité', 'Seguridad', 'Segurança', 'الأمان'],
    ['Email Infrastructure', 'Infrastructure e-mail', 'Infraestructura de correo', 'Infraestrutura de e-mail', 'بنية البريد'],
    ['Email Monitoring', 'Suivi des e-mails', 'Supervisión de correo', 'Monitorização de e-mail', 'مراقبة البريد'],
    ['Platform Analytics', 'Analytique plateforme', 'Analítica de plataforma', 'Analítica da plataforma', 'تحليلات المنصة'],
    ['Platform Settings', 'Réglages plateforme', 'Ajustes de plataforma', 'Definições da plataforma', 'إعدادات المنصة'],
    ['Audit Log', 'Journal d’audit', 'Registro de auditoría', 'Registo de auditoria', 'سجل التدقيق'],
    ['Support', 'Assistance', 'Soporte', 'Suporte', 'الدعم'],
    ['Support Inbox', 'Boîte d’assistance', 'Bandeja de soporte', 'Caixa de suporte', 'صندوق الدعم'],
    ['General', 'Général', 'General', 'Geral', 'عام'],
    ['Organizations & Trials', 'Organisations et essais', 'Organizaciones y pruebas', 'Organizações e testes', 'المؤسسات والتجارب'],
    ['System & API', 'Système et API', 'Sistema y API', 'Sistema e API', 'النظام وAPI'],
    // Actions & Buttons
    ['Open', 'Ouvrir', 'Abrir', 'Abrir', 'فتح'],
    ['Manage', 'Gérer', 'Gestionar', 'Gerir', 'إدارة'],
    ['Account', 'Compte', 'Cuenta', 'Conta', 'حساب'],
    ['Activate', 'Activer', 'Activar', 'Ativar', 'تفعيل'],
    ['Suspend', 'Suspendre', 'Suspender', 'Suspender', 'تعليق'],
    ['Reactivate', 'Réactiver', 'Reactivar', 'Reativar', 'إعادة التفعيل'],
    ['Deactivate', 'Désactiver', 'Desactivar', 'Desativar', 'إلغاء التفعيل'],
    ['Delete', 'Supprimer', 'Eliminar', 'Eliminar', 'حذف'],
    ['Remove', 'Retirer', 'Quitar', 'Remover', 'إزالة'],
    ['Edit', 'Modifier', 'Editar', 'Editar', 'تعديل'],
    ['Save', 'Enregistrer', 'Guardar', 'Guardar', 'حفظ'],
    ['Saved', 'Enregistré', 'Guardado', 'Guardado', 'تم الحفظ'],
    ['Cancel', 'Annuler', 'Cancelar', 'Cancelar', 'إلغاء'],
    ['Close', 'Fermer', 'Cerrar', 'Fechar', 'إغلاق'],
    ['Refresh', 'Actualiser', 'Actualizar', 'Atualizar', 'تحديث'],
    ['Export CSV', 'Exporter CSV', 'Exportar CSV', 'Exportar CSV', 'تصدير CSV'],
    ['Import', 'Importer', 'Importar', 'Importar', 'استيراد'],
    ['Download', 'Télécharger', 'Descargar', 'Descarregar', 'تنزيل'],
    ['Upload', 'Téléverser', 'Subir', 'Carregar', 'رفع'],
    ['Copy', 'Copier', 'Copiar', 'Copiar', 'نسخ'],
    ['Copied', 'Copié', 'Copiado', 'Copiado', 'تم النسخ'],
    ['Create', 'Créer', 'Crear', 'Criar', 'إنشاء'],
    ['Add', 'Ajouter', 'Añadir', 'Adicionar', 'إضافة'],
    ['Send', 'Envoyer', 'Enviar', 'Enviar', 'إرسال'],
    ['Send test', 'Envoyer un test', 'Enviar prueba', 'Enviar teste', 'إرسال اختبار'],
    ['Connect', 'Connecter', 'Conectar', 'Ligar', 'اتصال'],
    ['Disconnect', 'Déconnecter', 'Desconectar', 'Desligar', 'قطع الاتصال'],
    ['Connected', 'Connecté', 'Conectado', 'Ligado', 'متصل'],
    ['Not connected', 'Non connecté', 'No conectado', 'Não ligado', 'غير متصل'],
    ['Enabled', 'Activé', 'Activado', 'Ativo', 'مفعّل'],
    ['Disabled', 'Désactivé', 'Desactivado', 'Desativado', 'معطّل'],
    ['Off', 'Désactivé', 'Desactivado', 'Desligado', 'إيقاف'],
    ['Active', 'Actif', 'Activo', 'Ativo', 'نشط'],
    ['Pending', 'En attente', 'Pendiente', 'Pendente', 'قيد الانتظار'],
    ['Trial', 'Essai', 'Prueba', 'Teste', 'تجربة'],
    ['Expired', 'Expiré', 'Vencido', 'Expirado', 'منتهي'],
    ['All', 'Tout', 'Todo', 'Tudo', 'الكل'],
    ['Unread', 'Non lus', 'Sin leer', 'Não lidos', 'غير مقروء'],
    ['Select', 'Sélectionner', 'Seleccionar', 'Selecionar', 'تحديد'],
    ['Mark all read', 'Tout marquer lu', 'Marcar todo leído', 'Marcar tudo como lido', 'تعيين الكل كمقروء'],
    ['All caught up', 'Tout est à jour', 'Todo al día', 'Tudo em dia', 'اطلعت على الكل'],
    ['No notifications yet.', 'Aucune notification pour le moment.', 'Aún no hay notificaciones.', 'Ainda sem notificações.', 'لا توجد إشعارات بعد.'],
    ['See all', 'Tout voir', 'Ver todo', 'Ver tudo', 'عرض الكل'],
    ['View All', 'Tout voir', 'Ver todo', 'Ver tudo', 'عرض الكل'],
    ['View Full Profile', 'Voir le profil complet', 'Ver perfil completo', 'Ver perfil completo', 'عرض الملف الكامل'],
    ['View Journey', 'Voir le parcours', 'Ver recorrido', 'Ver percurso', 'عرض الرحلة'],
    ['See Details', 'Voir les détails', 'Ver detalles', 'Ver detalhes', 'عرض التفاصيل'],
    ['Take Action', 'Agir', 'Actuar', 'Agir', 'اتخاذ إجراء'],
    ['Explore More', 'Explorer plus', 'Explorar más', 'Explorar mais', 'استكشف المزيد'],
    // Email & SMTP Setup Assistant
    ['Choose how you want to set up email', 'Choisissez comment configurer votre e-mail', 'Elija cómo configurar su correo', 'Escolha como configurar o e-mail', 'اختر طريقة إعداد البريد الإلكتروني'],
    ['Quick Gmail Setup', 'Configuration rapide Gmail', 'Configuración rápida de Gmail', 'Configuração rápida do Gmail', 'إعداد Gmail السريع'],
    ['No cPanel needed', 'Sans cPanel', 'Sin cPanel', 'Sem cPanel', 'لا حاجة لـ cPanel'],
    ['Own Domain / cPanel / Custom SMTP', 'Propre domaine / cPanel / SMTP personnalisé', 'Dominio propio / cPanel / SMTP personalizado', 'Domínio próprio / cPanel / SMTP personalizado', 'نطاق خاص / cPanel / SMTP مخصص'],
    ['Custom server', 'Serveur personnalisé', 'Servidor personalizado', 'Servidor personalizado', 'خادم مخصص'],
    ['Gmail App Password setup guide', 'Guide du mot de passe d’application Gmail', 'Guía de contraseña de aplicación de Gmail', 'Guia de palavra-passe de app do Gmail', 'دليل كلمة مرور تطبيق Gmail'],
    ['Own domain & SMTP provider setup guides', 'Guides des fournisseurs SMTP et domaine propre', 'Guías de dominio propio y proveedores SMTP', 'Guias de domínio próprio e fornecedores SMTP', 'أدلة إعداد النطاق الخاص ومزودي SMTP'],
    ['Show guide', 'Afficher le guide', 'Mostrar guía', 'Mostrar guia', 'عرض الدليل'],
    ['Hide guide', 'Masquer le guide', 'Ocultar guía', 'Ocultar guia', 'إخفاء الدليل'],
    ['Show guides', 'Afficher les guides', 'Mostrar guías', 'Mostrar guias', 'عرض الأدلة'],
    ['Hide guides', 'Masquer les guides', 'Ocultar guías', 'Ocultar guias', 'إخفاء الأدلة'],
    ['Choose your email provider', 'Choisissez votre fournisseur d’e-mail', 'Elija su proveedor de correo', 'Escolha o seu fornecedor de e-mail', 'اختر مزود البريد الإلكتروني'],
    ['Mail / hosting provider', 'Fournisseur de messagerie / hébergement', 'Proveedor de correo / hosting', 'Fornecedor de e-mail / alojamento', 'مزود البريد / الاستضافة'],
    ['Connect your mail server', 'Connectez votre serveur de messagerie', 'Conecte su servidor de correo', 'Ligue o seu servidor de e-mail', 'اربط خادم البريد الخاص بك'],
    ['Your mail server', 'Votre serveur de messagerie', 'Su servidor de correo', 'O seu servidor de e-mail', 'خادم البريد الخاص بك'],
    ['Sending email addresses', 'Adresses e-mail d’envoi', 'Direcciones de envío', 'Endereços de envio', 'عناوين البريد المرسلة'],
    ['Add email', 'Ajouter un e-mail', 'Añadir correo', 'Adicionar e-mail', 'إضافة بريد'],
    ['Primary', 'Principal', 'Principal', 'Principal', 'أساسي'],
    ['Set primary', 'Définir comme principal', 'Definir como principal', 'Definir como principal', 'تعيين كأساسي'],
    ['Check and connect', 'Vérifier et connecter', 'Verificar y conectar', 'Verificar e ligar', 'فحص واتصال'],
    ['Verify & connect Gmail', 'Vérifier et connecter Gmail', 'Verificar y conectar Gmail', 'Verificar e ligar Gmail', 'تحقق واتصل بـ Gmail'],
    ['Ready to send', 'Prêt à envoyer', 'Listo para enviar', 'Pronto para enviar', 'جاهز للإرسال'],
    ['Needs SMTP setup', 'Configuration SMTP requise', 'Requiere configurar SMTP', 'Requer configuração SMTP', 'يحتاج إعداد SMTP'],
    ['Save sender', 'Enregistrer l’expéditeur', 'Guardar remitente', 'Guardar remetente', 'حفظ المرسل'],
    ['From email', 'E-mail d’expédition', 'Correo remitente', 'E-mail de envio', 'البريد المرسل'],
    ['Sender name', 'Nom de l’expéditeur', 'Nombre del remitente', 'Nome do remetente', 'اسم المرسل'],
    ['Reply-To email', 'E-mail de réponse', 'Correo de respuesta', 'E-mail de resposta', 'بريد الرد'],
    ['Primary sent-from email', 'E-mail d’envoi principal', 'Correo de envío principal', 'E-mail de envio principal', 'البريد الرئيسي للإرسال'],
    ['Mail Server & SMTP', 'Serveur mail et SMTP', 'Servidor de correo y SMTP', 'Servidor de e-mail e SMTP', 'خادم البريد وSMTP'],
    ['Sending & Contact Routing', 'Envoi et routage des contacts', 'Envío y enrutamiento de contacto', 'Envio e encaminhamento de contacto', 'توجيه الإرسال والتواصل'],
    // Payment Methods & Settings Sub-tabs
    ['Paystack', 'Paystack', 'Paystack', 'Paystack', 'بايستاك'],
    ['Stripe', 'Stripe', 'Stripe', 'Stripe', 'سترايب'],
    ['Mobile Money', 'Mobile Money', 'Dinero móvil', 'Dinheiro móvel', 'المال عبر الجوال'],
    ['Bank Transfer', 'Virement bancaire', 'Transferencia bancaria', 'Transferência bancária', 'تحويل بنكي'],
    ['Currency', 'Devise', 'Moneda', 'Moeda', 'العملة'],
    ['Save payment methods', 'Enregistrer les moyens de paiement', 'Guardar métodos de pago', 'Guardar métodos de pagamento', 'حفظ طرق الدفع'],
    ['Identity', 'Identité', 'Identidad', 'Identidade', 'الهوية'],
    ['Support & public contact', 'Support et contact public', 'Soporte y contacto público', 'Suporte e contacto público', 'الدعم والتواصل العام'],
    ['Regional defaults', 'Paramètres régionaux', 'Valores regionales', 'Predefinições regionais', 'الإعدادات الإقليمية'],
    ['Platform status', 'État de la plateforme', 'Estado de la plataforma', 'Estado da plataforma', 'حالة المنصة'],
    ['Password policy', 'Politique de mot de passe', 'Política de contraseñas', 'Política de palavra-passe', 'سياسة كلمة المرور'],
    ['Sign-in protection', 'Protection de connexion', 'Protección de acceso', 'Proteção de acesso', 'حماية تسجيل الدخول'],
    ['Authentication methods', 'Méthodes d’authentification', 'Métodos de autenticación', 'Métodos de autenticação', 'طرق المصادقة'],
    ['Sign-in & Password', 'Connexion et mot de passe', 'Acceso y contraseña', 'Acesso e palavra-passe', 'الدخول وكلمة المرور'],
    ['Two-Factor Auth', 'Double facteur (2FA)', 'Autenticación 2FA', 'Autenticação 2FA', 'المصادقة الثنائية'],
    ['Active Sessions', 'Sessions actives', 'Sesiones activas', 'Sessões ativas', 'الجلسات النشطة'],
    ['Sign-in & security', 'Connexion et sécurité', 'Acceso y seguridad', 'Acesso e segurança', 'الدخول والأمان'],
    // Directory Picker & Compose
    ['Pick recipients from your Directory (Employees & Clients)', 'Choisir les destinataires dans votre annuaire (Employés et Clients)', 'Elegir destinatarios de su directorio (Empleados y Clientes)', 'Escolher destinatários do diretório (Colaboradores e Clientes)', 'اختر المستلمين من دليلك (الموظفون والعملاء)'],
    ['All Employees', 'Tous les employés', 'Todos los empleados', 'Todos os colaboradores', 'جميع الموظفين'],
    ['All Clients', 'Tous les clients', 'Todos los clientes', 'Todos os clientes', 'جميع العملاء'],
    ['Everyone', 'Tout le monde', 'Todos', 'Todos', 'الجميع'],
    ['Select 1 or multiple people', 'Sélectionner 1 ou plusieurs personnes', 'Seleccionar 1 o varias personas', 'Selecionar 1 ou várias pessoas', 'اختر شخصاً أو أكثر'],
    ['Select shown', 'Tout sélectionner', 'Seleccionar mostrados', 'Selecionar visíveis', 'تحديد المعروض'],
    ['Clear', 'Effacer', 'Limpiar', 'Limpar', 'مسح'],
    ['Load selected into Recipients', 'Charger la sélection dans Destinataires', 'Cargar selección en Destinatarios', 'Carregar selecionados em Destinatários', 'تحميل المحددين إلى المستلمين'],
    ['Import / Manage directory', 'Importer / Gérer l’annuaire', 'Importar / Gestionar directorio', 'Importar / Gerir diretório', 'استيراد / إدارة الدليل'],
    ['Create account for institution', 'Créer un compte pour l’institution', 'Crear cuenta para la institución', 'Criar conta para a instituição', 'إنشاء حساب للمؤسسة'],
    ['Create user or timed testing account', 'Créer un utilisateur ou un compte test limité', 'Crear usuario o cuenta de prueba temporal', 'Criar utilizador ou conta de teste temporária', 'إنشاء مستخدم أو حساب تجريبي مؤقت'],
    ['Standard account', 'Compte standard', 'Cuenta estándar', 'Conta padrão', 'حساب عادي'],
    ['Timed testing account', 'Compte de test temporaire', 'Cuenta de prueba temporal', 'Conta de teste temporária', 'حساب تجريبي مؤقت'],
    ['Provision an institution', 'Créer une institution', 'Crear una institución', 'Criar uma instituição', 'إنشاء مؤسسة'],
    ['Manage institution', 'Gérer l’institution', 'Gestionar institución', 'Gerir instituição', 'إدارة المؤسسة'],
    // Nkabom Dashboard Cards
    ['Total Contacts', 'Total contacts', 'Total contactos', 'Total contactos', 'إجمالي جهات الاتصال'],
    ['Engagement Rate', 'Taux d’engagement', 'Tasa de interacción', 'Taxa de envolvimento', 'معدل التفاعل'],
    ['Avg. Score', 'Score moyen', 'Puntuación media', 'Pontuação média', 'متوسط التقييم'],
    ['In Pipeline', 'En cours', 'En pipeline', 'Em pipeline', 'في المسار'],
    ['Active Customers', 'Clients actifs', 'Clientes activos', 'Clientes ativos', 'العملاء النشطون'],
    ['Contact Profile', 'Profil du contact', 'Perfil del contacto', 'Perfil do contacto', 'ملف جهة الاتصال'],
    ['Activity Timeline', 'Chronologie d’activité', 'Línea de actividad', 'Cronologia de atividade', 'الجدول الزمني للنشاط'],
    ['Segments', 'Segments', 'Segmentos', 'Segmentos', 'الشرائح'],
    ['Smart Insights', 'Analyses intelligentes', 'Información inteligente', 'Análises inteligentes', 'رؤى ذكية'],
    ['Customer Journey', 'Parcours client', 'Recorrido del cliente', 'Jornada do cliente', 'رحلة العميل'],
    ['Recent Contacts', 'Contacts récents', 'Contactos recientes', 'Contactos recentes', 'جهات الاتصال الحديثة'],
    ['Quick Actions', 'Actions rapides', 'Acciones rápidas', 'Ações rápidas', 'إجراءات سريعة'],
    ['Recommended Actions', 'Actions recommandées', 'Acciones recomendadas', 'Ações recomendadas', 'إجراءات موصى بها'],
    ['Customer Segments', 'Segments clients', 'Segmentos de clientes', 'Segmentos de clientes', 'شرائح العملاء'],
    ['Growth Insights', 'Perspectives de croissance', 'Perspectivas de crecimiento', 'Perspetivas de crescimento', 'رؤى النمو'],
    ['Omnichannel Composer', 'Compositeur omnicanal', 'Redactor omnicanal', 'Compositor omnicanal', 'محرر متعدد القنوات'],
    ['Channels', 'Canaux', 'Canales', 'Canais', 'القنوات'],
    ['Best Send Times', 'Meilleurs horaires d’envoi', 'Mejores horas de envío', 'Melhores horários de envio', 'أفضل أوقات الإرسال'],
    ['Survey Performance', 'Performance des enquêtes', 'Rendimiento de encuestas', 'Desempenho dos inquéritos', 'أداء الاستطلاعات'],
    ['Recent Feedback & Insights', 'Retours récents et analyses', 'Comentarios recientes e ideas', 'Feedback recente e análises', 'التقييمات والرؤى الحديثة'],
    ['Create Survey', 'Créer une enquête', 'Crear encuesta', 'Criar inquérito', 'إنشاء استطلاع'],
    ['Create Invoice', 'Créer une facture', 'Crear factura', 'Criar fatura', 'إنشاء فاتورة'],
    ['Add Contact', 'Ajouter un contact', 'Añadir contacto', 'Adicionar contacto', 'إضافة جهة اتصال'],
    // Public Navbar & Landing
    ['Home', 'Accueil', 'Inicio', 'Início', 'الرئيسية'],
    ['Product', 'Produit', 'Producto', 'Produto', 'المنتج'],
    ['Solutions', 'Solutions', 'Soluciones', 'Soluções', 'الحلول'],
    ['Pricing', 'Tarifs', 'Precios', 'Preços', 'الأسعار'],
    ['Resources', 'Ressources', 'Recursos', 'Recursos', 'الموارد'],
    ['Contact', 'Contact', 'Contacto', 'Contacto', 'اتصل بنا'],
    ['Help', 'Aide', 'Ayuda', 'Ajuda', 'مساعدة'],
    ['Sign in', 'Connexion', 'Iniciar sesión', 'Entrar', 'تسجيل الدخول'],
    ['Open studio', 'Ouvrir le studio', 'Abrir estudio', 'Abrir estúdio', 'افتح الاستوديو'],
    ['Create an account', 'Créer un compte', 'Crear una cuenta', 'Criar uma conta', 'إنشاء حساب'],
    ['Return to platform', 'Retour à la plateforme', 'Volver a la plataforma', 'Voltar à plataforma', 'العودة إلى المنصة']
];

function phraseNormalize(value) {
    return String(value || '')
        .replace(/\u2019/g, "'")
        .replace(/\u2018/g, "'")
        .replace(/[\u201c\u201d]/g, '"')
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/\s+/g, ' ')
        .trim();
}

function phraseCatalog() {
    if (window.__phraseCatalog) return window.__phraseCatalog;
    const exact = Object.create(null);
    const lower = Object.create(null);
    const addEntry = (enRaw, fr, es, pt, ar) => {
        const en = phraseNormalize(enRaw);
        if (!en) return;
        const entry = { fr: fr || en, es: es || en, pt: pt || en, ar: ar || en };
        exact[en] = entry;
        lower[en.toLowerCase()] = entry;
    };
    STUDIO_I18N_ROWS.forEach((row) => addEntry(row[1], row[2], row[3], row[4], row[5]));
    (window.STUDIO_PHRASE_ROWS || []).forEach((row) => addEntry(row[0], row[1], row[2], row[3], row[4]));
    STUDIO_SYSTEM_PHRASES.forEach((row) => addEntry(row[0], row[1], row[2], row[3], row[4]));
    window.__phraseCatalog = { exact, lower, patterns: window.STUDIO_PHRASE_PATTERNS || [] };
    return window.__phraseCatalog;
}

function phraseLookupDirect(locale, key, catalog) {
    const extra = window.STUDIO_EXTRA_PHRASES && window.STUDIO_EXTRA_PHRASES[locale];
    if (extra && extra[key]) return extra[key];
    const extraLo = extraLowerMap(locale)[key.toLowerCase()];
    if (extraLo) return extraLo;
    const hit = catalog.exact[key] || catalog.lower[key.toLowerCase()];
    if (hit && hit[locale]) return hit[locale];
    return null;
}

function extraPattern(locale, expression, match) {
    const units = window.STUDIO_EXTRA_UNITS && window.STUDIO_EXTRA_UNITS[locale];
    if (!units) return null;
    const src = expression.source;
    if (src.indexOf('\\$') === 1 || src.indexOf('\\$') === 0) return units.perYear(match[1]);
    if (src.indexOf('trial sends') !== -1) return units.trialSends(match[1]);
    if (src.indexOf('external contacts') !== -1 && src.indexOf('seats') !== -1 && src.indexOf('Network') === -1) return units.seatsExternal(match[1], match[2]);
    if (src.indexOf('Network seats') === 1 && src.indexOf('external') !== -1) return units.networkExternal(match[1]);
    if (src.indexOf('Network seats') === 1) return units.networkSends(match[1]);
    if (src.indexOf('Starter') !== -1) return units.planSends(match[1], match[2]);
    if (src.indexOf('sends') !== -1 && src.indexOf('seats') !== -1) return units.seatsSends(match[1], match[2]);
    if (src.indexOf('external contacts') !== -1) return units.external(match[1]);
    if (src.indexOf('sends') !== -1) return units.sends(match[1]);
    if (src.indexOf('seats') !== -1) return units.seats(match[1]);
    if (src.indexOf('batches') !== -1) return units.batches(match[1]);
    if (src.indexOf('emails') !== -1) return units.emails(match[1]);
    if (src.indexOf('of ') === 1 && src.indexOf('people') !== -1) return units.ofPeople(match[1]);
    if (src.indexOf('people') !== -1) return units.people(match[1]);
    if (src.indexOf('total') !== -1) return units.total(match[1]);
    if (src.indexOf(' of ') !== -1) return units.of(match[1], match[2]);
    if (src.indexOf('waiting') !== -1) return units.waiting(match[1]);
    if (src.indexOf('conversations') !== -1) return units.conversations(match[1]);
    if (src.indexOf('institution') !== -1) return units.institutions(match[1]);
    if (src.indexOf('item') !== -1) return units.items(match[1]);
    if (src.indexOf('Latest') !== -1) return units.latest(match[1]);
    if (src.indexOf('trial ends') !== -1) return units.daysTrial(match[1], match[2]);
    if (src.indexOf('renews') !== -1) return units.daysRenew(match[1], match[2]);
    if (src.indexOf('Trial ended') !== -1) return units.trialEnded(match[1]);
    if (src.indexOf('Ended') === 1) return units.ended(match[1]);
    if (src.indexOf('Open term') !== -1) return units.openTerm();
    if (src.indexOf('Opening') !== -1) return units.opening(match[1]);
    if (src.indexOf('Manage') !== -1) return units.manage(match[1]);
    if (src.indexOf('Edit') !== -1) return units.edit(match[1]);
    return null;
}

function phraseRenderFor(locale, source) {
    const catalog = phraseCatalog();
    const key = phraseNormalize(source);
    if (!key) return null;
    if (locale === 'en') return key;
    const direct = phraseLookupDirect(locale, key, catalog);
    if (direct) return direct;
    // Strip decorative prefixes/suffixes (+ , ->, ↗, …, :, !) and re-attach after translating core phrase
    const aff = key.match(/^(\+\s*)?(.+?)(\s*(?:→|↗|›|…|\.\.\.|:|!))?$/);
    if (aff && (aff[1] || aff[3])) {
        const core = phraseNormalize(aff[2]);
        const hitCore = core ? phraseLookupDirect(locale, core, catalog) : null;
        if (hitCore) return (aff[1] || '') + hitCore + (aff[3] || '');
    }
    // Dynamic count phrases like "5 settings", "3 emails", "2 unread"
    const countMatch = key.match(/^(\d[\d,]*)\s+(settings?|emails?|unread|selected|users?|contacts?)$/i);
    if (countMatch) {
        const num = countMatch[1];
        const unit = countMatch[2].toLowerCase();
        const unitMap = {
            setting: { fr: 'réglage', es: 'ajuste', pt: 'definição', ar: 'إعداد' },
            settings: { fr: 'réglages', es: 'ajustes', pt: 'definições', ar: 'إعدادات' },
            email: { fr: 'e-mail', es: 'correo', pt: 'e-mail', ar: 'بريد' },
            emails: { fr: 'e-mails', es: 'correos', pt: 'e-mails', ar: 'رسائل بريد' },
            unread: { fr: 'non lus', es: 'sin leer', pt: 'não lidos', ar: 'غير مقروء' },
            selected: { fr: 'sélectionnés', es: 'seleccionados', pt: 'selecionados', ar: 'محدد' },
            user: { fr: 'utilisateur', es: 'usuario', pt: 'utilizador', ar: 'مستخدم' },
            users: { fr: 'utilisateurs', es: 'usuarios', pt: 'utilizadores', ar: 'مستخدمون' },
            contact: { fr: 'contact', es: 'contacto', pt: 'contacto', ar: 'جهة اتصال' },
            contacts: { fr: 'contacts', es: 'contactos', pt: 'contactos', ar: 'جهات اتصال' }
        };
        if (unitMap[unit] && unitMap[unit][locale]) {
            return `${num} ${unitMap[unit][locale]}`;
        }
    }
    for (let i = 0; i < catalog.patterns.length; i += 1) {
        const pattern = catalog.patterns[i];
        const match = key.match(pattern.re);
        if (!match) continue;
        const fn = pattern[locale];
        if (typeof fn === 'function') return fn(match);
        const generic = extraPattern(locale, pattern.re, match);
        if (generic) return generic;
    }
    // Translate composite labels like "Overview | Campaign Studio", "Starter · 2,000 sends / month", or "Journeys (3)"
    const paren = key.match(/^(.+?)\s*\((\d[\d,]*)\)$/);
    if (paren) {
        const inner = phraseRenderFor(locale, paren[1]);
        if (inner && inner !== paren[1]) return `${inner} (${paren[2]})`;
    }
    for (const sep of [' · ', ' | ', ' — ', ' - ']) {
        if (key.indexOf(sep) !== -1) {
            const parts = key.split(sep);
            if (parts.length >= 2 && parts.length <= 4) {
                let changed = false;
                const mapped = parts.map((part) => {
                    const tr = phraseRenderFor(locale, part);
                    if (tr && tr !== part) {
                        changed = true;
                        return tr;
                    }
                    return part;
                });
                if (changed) return mapped.join(sep);
            }
        }
    }
    return null;
}

function phraseRender(source) {
    const locale = currentStudioLocale();
    const key = phraseNormalize(source);
    if (!key) return null;
    if (locale === 'en') return key;
    const rendered = phraseRenderFor(locale, key);
    if (rendered) return rendered;
    return null;
}

function phrasePad(raw, translated) {
    const lead = String(raw).match(/^\s*/)[0];
    const trail = String(raw).match(/\s*$/)[0];
    return lead + translated + trail;
}

function translatePhraseText(node) {
    const parent = node.parentElement;
    if (!parent || parent.closest(PHRASE_SKIP)) return;
    const raw = node.nodeValue;
    if (!raw) return;
    const trimmed = phraseNormalize(raw);
    if (!trimmed) return;
    let source = PHRASE_ORIGIN.get(node);
    if (source) {
        const lastWritten = PHRASE_WRITTEN.get(node);
        // Only treat the text node as freshly overwritten by app JS if it differs from both source and what we wrote.
        if (trimmed !== source && trimmed !== lastWritten) {
            source = trimmed;
            PHRASE_ORIGIN.set(node, source);
        }
    } else {
        source = trimmed;
    }
    const locale = currentStudioLocale();
    const translated = locale === 'en' ? source : (phraseRenderFor(locale, source) || source);
    if (translated !== source || PHRASE_ORIGIN.has(node)) {
        PHRASE_ORIGIN.set(node, source);
        PHRASE_WRITTEN.set(node, phraseNormalize(translated));
        const next = phrasePad(raw, translated);
        if (node.nodeValue !== next) node.nodeValue = next;
    }
}

function walkPhrase(node) {
    if (!node) return;
    if (node.nodeType === 3) {
        translatePhraseText(node);
        return;
    }
    if (node.nodeType !== 1) return;
    if (node.closest && node.matches && node.matches(PHRASE_SKIP)) return;
    const children = node.childNodes;
    for (let i = 0; i < children.length; i += 1) walkPhrase(children[i]);
}

function translatePhraseAttrs(root) {
    if (!root || !root.querySelectorAll) return;
    const locale = currentStudioLocale();
    root.querySelectorAll(PHRASE_ATTRS.map((name) => '[' + name + ']').join(',')).forEach((el) => {
        if (el.closest('[data-i18n-skip]')) return;
        PHRASE_ATTRS.forEach((name) => {
            if (name === 'placeholder' && el.hasAttribute('data-i18n-placeholder')) return;
            if (name === 'aria-label' && el.hasAttribute('data-i18n-aria')) return;
            if (name === 'title' && el.hasAttribute('data-i18n-title')) return;
            const value = el.getAttribute(name);
            if (!value) return;
            const store = 'data-src-' + name;
            const lastAttr = 'data-tr-' + name;
            const trimmed = phraseNormalize(value);
            let source = el.getAttribute(store);
            if (source) {
                const lastWritten = el.getAttribute(lastAttr) || '';
                if (trimmed !== source && trimmed !== lastWritten) {
                    source = trimmed;
                    el.setAttribute(store, source);
                }
            } else {
                source = trimmed;
            }
            const translated = locale === 'en' ? source : (phraseRenderFor(locale, source) || source);
            if (translated !== source || el.hasAttribute(store)) {
                el.setAttribute(store, source);
                el.setAttribute(lastAttr, phraseNormalize(translated));
                if (translated !== value) el.setAttribute(name, translated);
            }
        });
    });
}

function translatePhraseTitle() {
    const html = document.documentElement;
    const current = phraseNormalize(document.title);
    if (!current) return;
    const locale = currentStudioLocale();
    let source = html.getAttribute('data-src-title');
    if (source) {
        const lastWritten = html.getAttribute('data-tr-title') || '';
        if (current !== source && current !== lastWritten) {
            source = current;
            html.setAttribute('data-src-title', source);
        }
    } else {
        source = current;
    }
    const translated = locale === 'en' ? source : (phraseRenderFor(locale, source) || source);
    if (translated !== source || html.hasAttribute('data-src-title')) {
        html.setAttribute('data-src-title', source);
        html.setAttribute('data-tr-title', phraseNormalize(translated));
        if (document.title !== translated) document.title = translated;
    }
}

let phraseTimer = 0;
let phraseApplying = false;

function applyPhraseLocale(root) {
    if (phraseApplying) return;
    if (!window.STUDIO_PHRASE_ROWS && !STUDIO_I18N_ROWS.length) return;
    const host = root && root.nodeType === 1 ? root : document.body;
    if (!host) return;
    phraseApplying = true;
    const observer = window.__phraseObserver;
    if (observer) observer.disconnect();
    walkPhrase(host);
    translatePhraseAttrs(host);
    translatePhraseTitle();
    if (observer) {
        observer.observe(document.documentElement, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: PHRASE_ATTRS
        });
    }
    phraseApplying = false;
}

function schedulePhraseLocale() {
    if (phraseApplying || phraseTimer) return;
    phraseTimer = requestAnimationFrame(() => {
        phraseTimer = 0;
        applyPhraseLocale(document.body);
    });
}

function mountStudioLocale() {
    if (document.querySelector('.hx-lang, .locale-switch, .studio-locale')) return;
    if (!document.body || document.body.classList.contains('has-studio-sidebar') || document.querySelector('.app-header .app-nav')) return;
    if (!document.getElementById('studioLocaleStyle')) {
        const style = document.createElement('style');
        style.id = 'studioLocaleStyle';
        style.textContent = '.studio-locale{display:inline-flex;align-items:center}.studio-locale select{border:1px solid currentColor;background:transparent;color:inherit;border-radius:999px;padding:.35rem .75rem;font:inherit;font-size:.82rem;cursor:pointer}.ia-board,.aa-shell{position:relative}.ia-board>.studio-locale,.aa-shell>.studio-locale{position:absolute;top:.85rem;inset-inline-end:.85rem;z-index:4}.ia-board>.studio-locale select,.aa-shell>.studio-locale select{background:#fff;color:#1c1630;border-color:rgba(28,22,48,.2)}';
        document.head.appendChild(style);
    }
    const wrap = document.createElement('label');
    wrap.className = 'studio-locale';
    wrap.setAttribute('data-i18n-skip', '');
    const select = document.createElement('select');
    select.setAttribute('aria-label', t('common.language'));
    STUDIO_LOCALES.forEach((item) => {
        const option = document.createElement('option');
        option.value = item.code;
        option.textContent = item.name;
        select.appendChild(option);
    });
    select.value = currentStudioLocale();
    select.addEventListener('change', () => setStudioLocale(select.value));
    wrap.appendChild(select);
    const host = document.querySelector('.public-links')
        || document.querySelector('.ia-board')
        || document.querySelector('.aa-shell')
        || document.querySelector('header')
        || document.body;
    if (host.classList && host.classList.contains('public-links')) host.appendChild(wrap);
    else host.prepend(wrap);
}

function fillLocaleSelect(select) {
    if (!select) return;
    const current = select.value || currentStudioLocale();
    select.textContent = '';
    STUDIO_LOCALES.forEach((item) => {
        const option = document.createElement('option');
        option.value = item.code;
        option.textContent = item.name;
        select.appendChild(option);
    });
    select.value = studioLocaleKnown(current) ? current : 'en';
}

function bootStudioLocale() {
    fillLocaleSelect(document.getElementById('orgLocale'));
    fillLocaleSelect(document.getElementById('meLocale'));
    applyStudioLocale(document);
    mountStudioLocale();
    if (!window.__phraseObserver && document.body) {
        window.__phraseObserver = new MutationObserver(schedulePhraseLocale);
        window.__phraseObserver.observe(document.documentElement, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: PHRASE_ATTRS
        });
    }
}

document.addEventListener('tha-locale', () => {
    document.querySelectorAll('.studio-locale select, .locale-select').forEach((select) => {
        select.value = currentStudioLocale();
        select.setAttribute('aria-label', t('common.language'));
    });
    const notifyBtn = document.getElementById('studioNotifyBtn');
    if (notifyBtn) notifyBtn.setAttribute('aria-label', t('notify.title'));
    const readAll = document.getElementById('studioNotifyRead');
    if (readAll) readAll.textContent = t('notify.readAll');
    const notifyTitle = document.querySelector('#studioNotifyPanel header strong');
    if (notifyTitle) notifyTitle.textContent = t('notify.title');
    const notifyHelp = document.querySelector('#studioNotifyPanel .studio-notify-foot');
    if (notifyHelp) notifyHelp.textContent = t('notify.help');
    applyPhraseLocale(document.body);
});

document.addEventListener('tha-workspace', () => {
    applyStudioLocale(document);
});

window.addEventListener('pageshow', () => {
    applyStudioLocale(document);
});

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        applyPhraseLocale(document.body);
    }
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootStudioLocale);
} else {
    bootStudioLocale();
}
