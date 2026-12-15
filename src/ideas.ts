import type { Puzzle } from './progress'
export const terms: Record<string, string> = {
  'Mate em 1':
    'Xeque é um ataque ao rei. É mate quando não dá para fugir, capturar quem ataca ou bloquear o ataque.',
  'Mate em 2': 'Mate em dois é dar xeque-mate na sua segunda jogada, mesmo com a defesa do rival.',
  Promoção: 'Na última fileira, o peão vira dama, torre, bispo ou cavalo. Isso se chama promoção.',
  'Finais de peões':
    'Com poucas peças, o rei também ajuda a atacar. Na oposição, os reis se encaram com uma casa entre eles e quem joga precisa ceder espaço ou mover um peão.',
  Garfo: 'Um garfo é um ataque de uma peça a dois ou mais alvos ao mesmo tempo.',
  Espeto: 'No espeto, uma peça valiosa precisa sair da frente e deixa outra exposta atrás dela.',
  'Ataque descoberto': 'Uma peça sai do caminho e libera o ataque de outra que estava atrás.',
  'Ganho de material':
    'Ganhar material é sair da troca com mais valor em peças. Conte o que você ganha e o que pode perder.',
  Cravada:
    'Uma peça está cravada quando sair do caminho expõe outra mais valiosa. Se expõe o próprio rei, sair é ilegal.',
}
export function question(p: Puzzle) {
  const check = p.steps[0].best.score > 29000
  const options: Record<string, string> = {
    Garfo: 'Atacar dois alvos',
    Espeto: 'Desviar a peça da frente',
    Promoção: 'Levar um peão até o fim',
    'Mate em 2': 'Forçar uma resposta e dar mate',
  }
  let right = options[p.theme]
  const last = p.moves.at(-1)!.slice(2, 4)
  if (p.moves.length === 4 && p.theme === 'Garfo') right += ' e capturar em ' + last
  if (p.moves.length === 4 && p.theme === 'Espeto') right += ' para alcançar ' + last
  if (p.theme === 'Promoção' && p.moves.at(-1)?.endsWith('q')) right += ' na coluna ' + last[0]
  if (!right || (p.group === 4 && !check)) return
  const distractors: Record<string, string[]> = {
    Garfo: ['Defender um alvo só', 'Buscar uma troca igual'],
    Espeto: ['Recuar a peça que ataca', 'Apenas defender o rei'],
    Promoção: ['Esperar o rei adversário chegar', 'Bloquear o próprio peão'],
    'Mate em 2': ['Procurar uma troca igual', 'Apenas ganhar material'],
  }
  const answers = [...distractors[p.theme]]
  answers.splice(p.rating % 3, 0, right)
  return { answers, right }
}
