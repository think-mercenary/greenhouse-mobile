import { useEffect, useState } from 'react';
type T = { id: number; text: string; err: boolean };
let push: (t: T) => void = () => undefined, seq = 0;
export const toast = (text: string, err = false) => push({ id: ++seq, text, err });
export function Toasts() {
  const [list, setList] = useState<T[]>([]);
  useEffect(() => { push = (t) => { setList((l) => [...l, t]); setTimeout(() => setList((l) => l.filter((x) => x.id !== t.id)), t.err ? 4500 : 2600); }; }, []);
  return <div className="toasts">{list.map((t) => <div key={t.id} className={`toast${t.err ? ' err' : ''}`}>{t.text}</div>)}</div>;
}
