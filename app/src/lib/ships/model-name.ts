// the simplest name RSI's ship search finds ("Aegis Gladius" -> "Gladius")
const MAKERS =
  /^(Aegis Dynamics|Aegis|Anvil Aerospace|Anvil|Aopoa|Argo Astronautics|Argo|Banu|Consolidated Outland|CNOU|Crusader Industries|Crusader|Drake Interplanetary|Drake|Esperia|Gatac|Greycat|Kruger|Mirai|MISC|Musashi|Origin Jumpworks|Origin|RSI|Roberts Space Industries|Tumbril|Vanduul|Xi'an)\s+/i

export function modelName(name: string): string {
  const model = name.replace(MAKERS, '').trim()
  return model || name
}
