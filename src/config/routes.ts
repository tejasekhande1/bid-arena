import type { SetupArea } from '../utils/setupReadiness.ts'

export const ROUTES = {
  landing: '/',
  setup: (section: SetupArea = 'tournament') => `/setup/${section}`,
  captainDraw: '/draw',
  liveAuction: '/auction',
}
