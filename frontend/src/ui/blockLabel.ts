import type { Block } from '../stadium/types'

export const blockPrefix = (block: Block) => block.kind === 'lodge' ? 'ВИП' : 'Блок'
export const blockLabel = (block: Block) => `${blockPrefix(block)} ${block.label}`
