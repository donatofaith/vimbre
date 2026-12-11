-- Enable the reviewed AI Record suggestion task with the existing approved workstream AI route.
-- The AI only suggests groups; database writes remain explicit and separately authorised.
insert into public.ai_task_routes(task,primary_model_id,fallback_model_id,max_output_tokens,temperature,enabled)
select 'records_file',primary_model_id,fallback_model_id,least(max_output_tokens,4096),temperature,enabled
from public.ai_task_routes where task='role_workstream' and enabled=true
on conflict(task) do nothing;
