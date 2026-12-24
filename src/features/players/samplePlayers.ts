import { setForRole } from '../../stores/setupStore.ts'
import type {
  BattingStyle,
  BowlingStyle,
  PlayerInput,
  PlayerRole,
  PlayerSet,
} from '../../types/tournament.ts'

type RosterEntry = [name: string, role: PlayerRole, batting: BattingStyle, bowling: BowlingStyle]

const R: BattingStyle = 'Right-hand'
const L: BattingStyle = 'Left-hand'
const NONE: BowlingStyle = 'Does not bowl'

// Well-known cricketers with their real roles and styles, best known first, so the
// iconic and marquee slots go to the biggest names.
const ROSTER: RosterEntry[] = [
  ['Virat Kohli', 'Batter', R, NONE],
  ['Jasprit Bumrah', 'Bowler', R, 'Right-arm fast'],
  ['Rohit Sharma', 'Batter', R, NONE],
  ['Ben Stokes', 'All-rounder', L, 'Right-arm fast'],
  ['MS Dhoni', 'Wicket-keeper', R, NONE],
  ['Rashid Khan', 'Bowler', R, 'Leg spin'],
  ['Steve Smith', 'Batter', R, 'Leg spin'],
  ['Pat Cummins', 'Bowler', R, 'Right-arm fast'],
  ['Jos Buttler', 'Wicket-keeper', R, NONE],
  ['Hardik Pandya', 'All-rounder', R, 'Right-arm fast'],
  ['Kane Williamson', 'Batter', R, NONE],
  ['Mitchell Starc', 'Bowler', L, 'Left-arm fast'],
  ['Babar Azam', 'Batter', R, NONE],
  ['Ravindra Jadeja', 'All-rounder', L, 'Left-arm spin'],
  ['Shaheen Afridi', 'Bowler', L, 'Left-arm fast'],
  ['Quinton de Kock', 'Wicket-keeper', L, NONE],
  ['Glenn Maxwell', 'All-rounder', R, 'Off spin'],
  ['Trent Boult', 'Bowler', R, 'Left-arm fast'],
  ['Joe Root', 'Batter', R, 'Off spin'],
  ['Rishabh Pant', 'Wicket-keeper', L, NONE],
  ['Shubman Gill', 'Batter', R, NONE],
  ['Kagiso Rabada', 'Bowler', L, 'Right-arm fast'],
  ['Shakib Al Hasan', 'All-rounder', L, 'Left-arm spin'],
  ['David Warner', 'Batter', L, NONE],
  ['Yuzvendra Chahal', 'Bowler', R, 'Leg spin'],
  ['Sanju Samson', 'Wicket-keeper', R, NONE],
  ['Suryakumar Yadav', 'Batter', R, NONE],
  ['Axar Patel', 'All-rounder', L, 'Left-arm spin'],
  ['Mohammed Siraj', 'Bowler', R, 'Right-arm fast'],
  ['KL Rahul', 'Wicket-keeper', R, NONE],
  ['Travis Head', 'Batter', L, 'Off spin'],
  ['Mohammed Shami', 'Bowler', R, 'Right-arm fast'],
  ['Andre Russell', 'All-rounder', R, 'Right-arm fast'],
  ['Heinrich Klaasen', 'Wicket-keeper', R, NONE],
  ['Yashasvi Jaiswal', 'Batter', L, NONE],
  ['Kuldeep Yadav', 'Bowler', L, 'Left-arm spin'],
  ['Sunil Narine', 'All-rounder', L, 'Off spin'],
  ['Devon Conway', 'Batter', L, NONE],
  ['Arshdeep Singh', 'Bowler', L, 'Left-arm fast'],
  ['Marcus Stoinis', 'All-rounder', R, 'Right-arm medium'],
  ['Ishan Kishan', 'Wicket-keeper', L, NONE],
  ['Faf du Plessis', 'Batter', R, NONE],
  ['Josh Hazlewood', 'Bowler', L, 'Right-arm fast'],
  ['Washington Sundar', 'All-rounder', L, 'Off spin'],
  ['Mohammad Rizwan', 'Wicket-keeper', R, NONE],
  ['Shreyas Iyer', 'Batter', R, NONE],
  ['Adam Zampa', 'Bowler', R, 'Leg spin'],
  ['Moeen Ali', 'All-rounder', L, 'Off spin'],
  ['Nicholas Pooran', 'Wicket-keeper', L, NONE],
  ['Ruturaj Gaikwad', 'Batter', R, NONE],
  ['Bhuvneshwar Kumar', 'Bowler', R, 'Right-arm medium'],
  ['Mitchell Marsh', 'All-rounder', R, 'Right-arm medium'],
  ['Phil Salt', 'Wicket-keeper', R, NONE],
  ['Harry Brook', 'Batter', R, NONE],
  ['Lockie Ferguson', 'Bowler', R, 'Right-arm fast'],
  ['Cameron Green', 'All-rounder', R, 'Right-arm fast'],
  ['Dinesh Karthik', 'Wicket-keeper', R, NONE],
  ['Tilak Varma', 'Batter', L, NONE],
  ['Ravichandran Ashwin', 'Bowler', R, 'Off spin'],
  ['Liam Livingstone', 'All-rounder', R, 'Leg spin'],
  ['Jonny Bairstow', 'Wicket-keeper', R, NONE],
  ['Aiden Markram', 'Batter', R, 'Off spin'],
  ['Anrich Nortje', 'Bowler', R, 'Right-arm fast'],
  ['Shivam Dube', 'All-rounder', L, 'Right-arm medium'],
  ['Alex Carey', 'Wicket-keeper', L, NONE],
  ['Rinku Singh', 'Batter', L, NONE],
  ['Wanindu Hasaranga', 'Bowler', R, 'Leg spin'],
  ['Sam Curran', 'All-rounder', L, 'Left-arm medium'],
  ['Tom Latham', 'Wicket-keeper', L, NONE],
  ['Daryl Mitchell', 'Batter', R, 'Right-arm medium'],
  ['Mark Wood', 'Bowler', R, 'Right-arm fast'],
  ['Mitchell Santner', 'All-rounder', L, 'Left-arm spin'],
  ['Litton Das', 'Wicket-keeper', R, NONE],
  ['Rachin Ravindra', 'All-rounder', L, 'Left-arm spin'],
  ['Noor Ahmad', 'Bowler', R, 'Left-arm spin'],
  ['Marco Jansen', 'All-rounder', L, 'Left-arm fast'],
  ['Kusal Mendis', 'Wicket-keeper', R, NONE],
  ['Abhishek Sharma', 'Batter', L, 'Left-arm spin'],
  ['Varun Chakravarthy', 'Bowler', R, 'Leg spin'],
  ['Krunal Pandya', 'All-rounder', L, 'Left-arm spin'],
  ['Dhruv Jurel', 'Wicket-keeper', R, NONE],
  ['Fakhar Zaman', 'Batter', L, NONE],
  ['Matheesha Pathirana', 'Bowler', R, 'Right-arm fast'],
  ['Nitish Kumar Reddy', 'All-rounder', R, 'Right-arm medium'],
  ['Jitesh Sharma', 'Wicket-keeper', R, NONE],
  ['David Miller', 'Batter', L, NONE],
  ['Jofra Archer', 'Bowler', R, 'Right-arm fast'],
  ['Jason Holder', 'All-rounder', R, 'Right-arm medium'],
  ['Shai Hope', 'Wicket-keeper', R, NONE],
  ['Rajat Patidar', 'Batter', R, NONE],
  ['Avesh Khan', 'Bowler', R, 'Right-arm fast'],
  ['Azmatullah Omarzai', 'All-rounder', R, 'Right-arm fast'],
  ['Rahmanullah Gurbaz', 'Wicket-keeper', R, NONE],
  ['Prithvi Shaw', 'Batter', R, NONE],
  ['Harshal Patel', 'Bowler', R, 'Right-arm medium'],
  ['Riyan Parag', 'All-rounder', R, 'Off spin'],
]

const BASE_PRICE_CYCLE = [100, 75, 50, 50]
const MARQUEE_COUNT = 4

// Test data for rehearsing the auction (plan section 9). The first players are iconic,
// the next few go into the first set (Marquee by default), the rest into their role's set.
// Past the end of the roster, names repeat with a number so every player stays distinct.
export function createSamplePlayers(
  count: number,
  iconicCount: number,
  sets: PlayerSet[],
): PlayerInput[] {
  return Array.from({ length: count }, (_, i) => {
    const [baseName, role, battingStyle, bowlingStyle] = ROSTER[i % ROSTER.length]
    const round = Math.floor(i / ROSTER.length)
    const isIconic = i < iconicCount
    const isMarquee = !isIconic && i < iconicCount + MARQUEE_COUNT
    const set = isMarquee ? sets[0] : (setForRole(sets, role) ?? sets[0])
    return {
      name: round === 0 ? baseName : `${baseName} ${round + 1}`,
      employeeId: `EMP${101 + i}`,
      role,
      battingStyle,
      bowlingStyle,
      basePrice: isIconic ? null : BASE_PRICE_CYCLE[i % BASE_PRICE_CYCLE.length],
      setId: isIconic ? null : (set?.id ?? null),
      isIconic,
    }
  })
}
