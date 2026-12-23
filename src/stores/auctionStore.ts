import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Player, Team } from '../types/tournament.ts'
import { newId } from '../utils/id.ts'

// Auction-day progress, kept apart from setup so resetting the auction never touches
// teams or players (plan R6.5).
export interface CaptainPick {
  teamId: string
  playerId: string
  drawnAt: string
}

export interface Bid {
  teamId: string
  amount: number
  at: string
}

export interface Sale {
  playerId: string
  teamId: string
  price: number
  round: 1 | 2
  at: string
}

export type LogKind =
  | 'start'
  | 'bid'
  | 'sold'
  | 'unsold'
  | 'skip'
  | 'pick'
  | 'round'
  | 'finish'
  | 'undo'

export interface LogEntry {
  id: string
  at: string
  kind: LogKind
  playerId?: string
  teamId?: string
  amount?: number
  count?: number
  note?: string
}

export interface AuctionProgress {
  started: boolean
  round: 1 | 2
  // Players still to come up this round; queue[0] is the player on the block.
  queue: string[]
  // Bids on the player on the block, oldest first.
  bids: Bid[]
  sales: Sale[]
  // Players passed in the current round.
  unsold: string[]
  // Set when the auctioneer ends the auction without another round.
  finished: boolean
}

const EMPTY_PROGRESS: AuctionProgress = {
  started: false,
  round: 1,
  queue: [],
  bids: [],
  sales: [],
  unsold: [],
  finished: false,
}

const UNDO_LIMIT = 100

interface UndoStep {
  progress: AuctionProgress
  label: string
}

interface AuctionState {
  captainPicks: CaptainPick[]
  progress: AuctionProgress
  undoStack: UndoStep[]
  log: LogEntry[]
  addCaptainPick: (teamId: string, playerId: string) => void
  resetCaptainDraw: () => void
  startAuction: (order: string[]) => void
  placeBid: (teamId: string, amount: number) => void
  sell: () => void
  markUnsold: () => void
  skip: () => void
  bringUp: (playerId: string) => void
  startSecondRound: (order: string[]) => void
  finishAuction: () => void
  undo: () => void
  resetAuction: () => void
}

function now(): string {
  return new Date().toISOString()
}

function entry(kind: LogKind, fields: Omit<LogEntry, 'id' | 'at' | 'kind'> = {}): LogEntry {
  return { id: newId(), at: now(), kind, ...fields }
}

export const useAuctionStore = create<AuctionState>()(
  persist(
    (set, get) => {
      // Every auction action saves the previous progress first, so Undo can restore it
      // exactly, budgets and squads included (plan R4.6, Q12).
      function commit(label: string, next: AuctionProgress, logged: LogEntry) {
        const { progress, undoStack, log } = get()
        set({
          progress: next,
          undoStack: [...undoStack, { progress, label }].slice(-UNDO_LIMIT),
          log: [...log, logged],
        })
      }

      return {
        captainPicks: [],
        progress: EMPTY_PROGRESS,
        undoStack: [],
        log: [],

        // Each team and each captain can be picked once (plan R3.3).
        addCaptainPick: (teamId, playerId) =>
          set((state) =>
            state.captainPicks.some((pick) => pick.teamId === teamId || pick.playerId === playerId)
              ? state
              : {
                  captainPicks: [...state.captainPicks, { teamId, playerId, drawnAt: now() }],
                },
          ),

        resetCaptainDraw: () => set({ captainPicks: [] }),

        startAuction: (order) => {
          if (get().progress.started) return
          commit(
            'start of the auction',
            { ...EMPTY_PROGRESS, started: true, queue: order },
            entry('start', { count: order.length }),
          )
        },

        placeBid: (teamId, amount) => {
          const { progress } = get()
          const playerId = progress.queue[0]
          const highest = progress.bids.at(-1)
          if (!playerId || (highest && amount <= highest.amount)) return
          commit(
            `bid of ${amount}`,
            { ...progress, bids: [...progress.bids, { teamId, amount, at: now() }] },
            entry('bid', { playerId, teamId, amount }),
          )
        },

        sell: () => {
          const { progress } = get()
          const [playerId, ...rest] = progress.queue
          const winning = progress.bids.at(-1)
          if (!playerId || !winning) return
          commit(
            'sale',
            {
              ...progress,
              queue: rest,
              bids: [],
              sales: [
                ...progress.sales,
                {
                  playerId,
                  teamId: winning.teamId,
                  price: winning.amount,
                  round: progress.round,
                  at: now(),
                },
              ],
            },
            entry('sold', { playerId, teamId: winning.teamId, amount: winning.amount }),
          )
        },

        markUnsold: () => {
          const { progress } = get()
          const [playerId, ...rest] = progress.queue
          if (!playerId || progress.bids.length > 0) return
          commit(
            'unsold',
            { ...progress, queue: rest, unsold: [...progress.unsold, playerId] },
            entry('unsold', { playerId }),
          )
        },

        skip: () => {
          const { progress } = get()
          const [playerId, ...rest] = progress.queue
          if (!playerId || rest.length === 0 || progress.bids.length > 0) return
          commit('skip', { ...progress, queue: [...rest, playerId] }, entry('skip', { playerId }))
        },

        bringUp: (playerId) => {
          const { progress } = get()
          if (progress.bids.length > 0 || progress.queue[0] === playerId) return
          if (!progress.queue.includes(playerId)) return
          commit(
            'change of player',
            { ...progress, queue: [playerId, ...progress.queue.filter((id) => id !== playerId)] },
            entry('pick', { playerId }),
          )
        },

        startSecondRound: (order) => {
          const { progress } = get()
          if (progress.round !== 1 || progress.queue.length > 0 || order.length === 0) return
          commit(
            'start of round 2',
            { ...progress, round: 2, queue: order, bids: [], unsold: [] },
            entry('round', { count: order.length }),
          )
        },

        finishAuction: () => {
          const { progress } = get()
          if (progress.finished || progress.queue.length > 0) return
          commit(
            'end of the auction',
            { ...progress, finished: true },
            entry('finish', { count: progress.unsold.length }),
          )
        },

        undo: () => {
          const { undoStack, log } = get()
          const last = undoStack.at(-1)
          if (!last) return
          set({
            progress: last.progress,
            undoStack: undoStack.slice(0, -1),
            log: [...log, entry('undo', { note: last.label })],
          })
        },

        // Clears bidding progress only; setup and the captain draw stay as they are.
        resetAuction: () => set({ progress: EMPTY_PROGRESS, undoStack: [], log: [] }),
      }
    },
    {
      name: 'npl-auction:auction',
      version: 2,
      // v2 adds bidding progress next to the captain picks.
      migrate: (persisted) => ({
        ...(persisted as object),
        progress: EMPTY_PROGRESS,
        undoStack: [],
        log: [],
      }),
    },
  ),
)

// Picks whose team or captain was changed in setup after the draw are ignored.
export function validCaptainPicks(
  picks: CaptainPick[],
  teams: Team[],
  players: Player[],
): CaptainPick[] {
  const teamIds = new Set(teams.map((team) => team.id))
  const iconicIds = new Set(players.filter((player) => player.isIconic).map((player) => player.id))
  return picks.filter((pick) => teamIds.has(pick.teamId) && iconicIds.has(pick.playerId))
}
