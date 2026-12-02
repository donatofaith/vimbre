-- Add annual Stripe prices without changing plan allowances or ownership rules.
do $$
declare source text;
begin
 source:=pg_get_functiondef('private.billing_live_backend(text,jsonb)'::regprocedure);
 if position('price_1UVUXm4AwSci2kG6lxKPqCNa' in source)=0 then raise exception 'Live billing function does not match the reviewed version';end if;
 source:=replace(source,'''price_1UVUXb4AwSci2kG6vvor5nsm'',''price_1UVUXg4AwSci2kG6AX2jfzEK'',''price_1UVUXm4AwSci2kG6lxKPqCNa''','''price_1UVUXb4AwSci2kG6vvor5nsm'',''price_1UVUXg4AwSci2kG6AX2jfzEK'',''price_1UVUXm4AwSci2kG6lxKPqCNa'',''price_1Ui3Rv4AwSci2kG6edz7DyMU'',''price_1Ui3S44AwSci2kG6pvtzH6YK'',''price_1Ui3Rh4AwSci2kG6lSfPdcdG''');
 execute source;

 source:=pg_get_functiondef('private.billing_vimbre_sandbox_backend(text,jsonb)'::regprocedure);
 if position('price_1UZdwY37hPqNQsXzPihmSZKI' in source)=0 then raise exception 'Sandbox billing function does not match the reviewed version';end if;
 source:=replace(source,'''price_1UZdwT37hPqNQsXzKXwxDQvr'',''price_1UZdwU37hPqNQsXzzeLVv51e'',''price_1UZdwY37hPqNQsXzPihmSZKI''','''price_1UZdwT37hPqNQsXzKXwxDQvr'',''price_1UZdwU37hPqNQsXzzeLVv51e'',''price_1UZdwY37hPqNQsXzPihmSZKI'',''price_1Ui3Jl37hPqNQsXzcJZ8krXc'',''price_1Ui3Jy37hPqNQsXzwnNa6mqO'',''price_1Ui3K337hPqNQsXz6UULPYTL''');
 execute source;

 source:=pg_get_functiondef('private.billing_apply_live_plan()'::regprocedure);
 source:=replace(source,'''price_1UVUXb4AwSci2kG6vvor5nsm'' then ''starter''','''price_1UVUXb4AwSci2kG6vvor5nsm'' then ''starter'' when ''price_1Ui3Rv4AwSci2kG6edz7DyMU'' then ''starter''');
 source:=replace(source,'''price_1UVUXg4AwSci2kG6AX2jfzEK'' then ''growth''','''price_1UVUXg4AwSci2kG6AX2jfzEK'' then ''growth'' when ''price_1Ui3S44AwSci2kG6pvtzH6YK'' then ''growth''');
 source:=replace(source,'''price_1UVUXm4AwSci2kG6lxKPqCNa'' then ''business''','''price_1UVUXm4AwSci2kG6lxKPqCNa'' then ''business'' when ''price_1Ui3Rh4AwSci2kG6lSfPdcdG'' then ''business''');
 if position('price_1Ui3Rv4AwSci2kG6edz7DyMU' in source)=0 or position('price_1Ui3S44AwSci2kG6pvtzH6YK' in source)=0 or position('price_1Ui3Rh4AwSci2kG6lSfPdcdG' in source)=0 then raise exception 'Annual live plan mappings were not added';end if;
 execute source;

 source:=pg_get_functiondef('private.billing_live_member_cap()'::regprocedure);
 source:=replace(source,'''price_1UVUXb4AwSci2kG6vvor5nsm'' then 10','''price_1UVUXb4AwSci2kG6vvor5nsm'' then 10 WHEN ''price_1Ui3Rv4AwSci2kG6edz7DyMU'' then 10');
 source:=replace(source,'''price_1UVUXg4AwSci2kG6AX2jfzEK'' then 50','''price_1UVUXg4AwSci2kG6AX2jfzEK'' then 50 WHEN ''price_1Ui3S44AwSci2kG6pvtzH6YK'' then 50');
 -- Business already uses the reviewed 250-person ELSE branch; add explicit annual mappings where the fallback would otherwise be wrong.
 if position('price_1Ui3Rv4AwSci2kG6edz7DyMU' in source)=0 or position('price_1Ui3S44AwSci2kG6pvtzH6YK' in source)=0 or position('else 250' in source)=0 then raise exception 'Annual member caps were not added';end if;
 execute source;

 source:=pg_get_functiondef('private.billing_trial_delivery(text,uuid,text)'::regprocedure);
 source:=replace(source,'''price_1UVUXb4AwSci2kG6vvor5nsm'' then ''Starter''','''price_1UVUXb4AwSci2kG6vvor5nsm'' then ''Starter'' WHEN ''price_1Ui3Rv4AwSci2kG6edz7DyMU'' then ''Starter''');
 source:=replace(source,'''price_1UVUXg4AwSci2kG6AX2jfzEK'' then ''Growth''','''price_1UVUXg4AwSci2kG6AX2jfzEK'' then ''Growth'' WHEN ''price_1Ui3S44AwSci2kG6pvtzH6YK'' then ''Growth''');
 source:=replace(source,'''price_1UVUXm4AwSci2kG6lxKPqCNa'' then ''Business''','''price_1UVUXm4AwSci2kG6lxKPqCNa'' then ''Business'' WHEN ''price_1Ui3Rh4AwSci2kG6lSfPdcdG'' then ''Business''');
 source:=replace(source,'''price_1UVUXb4AwSci2kG6vvor5nsm'' then 29','''price_1UVUXb4AwSci2kG6vvor5nsm'' then 29 WHEN ''price_1Ui3Rv4AwSci2kG6edz7DyMU'' then 348');
 source:=replace(source,'''price_1UVUXg4AwSci2kG6AX2jfzEK'' then 99','''price_1UVUXg4AwSci2kG6AX2jfzEK'' then 99 WHEN ''price_1Ui3S44AwSci2kG6pvtzH6YK'' then 1188');
 source:=replace(source,'''price_1UVUXm4AwSci2kG6lxKPqCNa'' then 249','''price_1UVUXm4AwSci2kG6lxKPqCNa'' then 249 WHEN ''price_1Ui3Rh4AwSci2kG6lSfPdcdG'' then 2988');
 source:=replace(source,'''trial_ends_at'',m.trial_ends_at','''interval'',case when a.price_id in(''price_1Ui3Rv4AwSci2kG6edz7DyMU'',''price_1Ui3S44AwSci2kG6pvtzH6YK'',''price_1Ui3Rh4AwSci2kG6lSfPdcdG'') then ''year'' else ''month'' end,''trial_ends_at'',m.trial_ends_at');
 if position('''interval'',case when a.price_id' in source)=0 then raise exception 'Annual reminder interval was not added';end if;
 execute source;
end$$;
