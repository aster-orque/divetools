import { redirect } from 'next/navigation'

/** /fr/outils : la liste complète est sur l'accueil. */
export default async function ToolsIndex({ params }: { params: Promise<{ locale: string }> }) {
  redirect(`/${(await params).locale}#outils`)
}
