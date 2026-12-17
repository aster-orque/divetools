import { Fragment } from 'react'

/** La marque : toujours en gras, point final bleu. */
export function Orque() {
  return <strong className="whitespace-nowrap font-extrabold text-black" translate="no">Orque<span className="text-primary">.</span></strong>
}

/** Remplace {orque} par la marque dans un texte du dictionnaire. */
export function Branded({ text }: { text: string }) {
  return <>{text.split('{orque}').map((part, i) => <Fragment key={i}>{i > 0 && <Orque />}{part}</Fragment>)}</>
}
