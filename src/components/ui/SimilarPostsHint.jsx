// «فيه مشاركات شبه اللي بتكتبه» — the community screen already computed the two closest existing posts and
// rendered nothing, so someone wrote a question that was answered last week and nobody told them. The block is
// its own component so a test can render it with posts and with none, without mounting the community screen.
export function SimilarPostsHint({ en, posts, onOpen }) {
  if (!Array.isArray(posts) || !posts.length) return null
  return (
    <div className="rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night" data-testid="similar-posts">
      <p className="font-bold text-slate-600 dark:text-slate-300">{en ? 'Already posted here' : 'فيه مشاركات شبه اللي بتكتبه'}</p>
      <ul className="mt-1 space-y-0.5">
        {posts.map(p => (
          <li key={p.id}>
            <button type="button" onClick={() => onOpen?.(p.id)} className="min-h-11 w-full text-start font-semibold text-brand underline dark:text-mint">
              {p.title || String(p.body || '').slice(0, 60)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
