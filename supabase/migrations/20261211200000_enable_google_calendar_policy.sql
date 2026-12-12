-- Allow a dedicated Google Calendar connection without restoring retired Gmail or Drive Capture integrations.
-- Workspace admins must still explicitly enable the new gcal provider in Connected tools.
alter table private.capture_tool_policy drop constraint if exists capture_tool_policy_allowed_check;
alter table private.capture_tool_policy add constraint capture_tool_policy_allowed_check
  check(allowed <@ array['teams','trello','slack','outlook','github','notion','asana','gcal']::text[]);
