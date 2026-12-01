-- Defense in depth: preserve existing owner-mediated RPC access.
alter table private.oauth_signup_pending enable row level security;
alter table private.console_contact_preferences enable row level security;
alter table private.console_marketing_email_queue enable row level security;
