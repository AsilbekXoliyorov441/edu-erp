create index if not exists ix_homeworksubscribers_by_chat on public.documents ((doc->'chatId'), _ct) where tbl = 'homeworkSubscribers';
create index if not exists ix_homeworksubscribers_by_group on public.documents ((doc->'groupId'), _ct) where tbl = 'homeworkSubscribers';
