create index if not exists ix_chessguests_by_token on public.documents ((doc->'token'), _ct) where tbl = 'chessGuests';
create index if not exists ix_chessguests_by_username on public.documents ((doc->'usernameLower'), _ct) where tbl = 'chessGuests';
