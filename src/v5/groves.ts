import type {Workshop,Tick} from './workshop'
import {nightGarden} from './greenNight'
import {pondGarden} from './greenPond'
import {inkGarden} from './greenInk'
import {tideGarden} from './greenTide'

export function groves5(space:Workshop):Tick{
  switch(space.i){
    case 1:return nightGarden(space)
    case 2:return pondGarden(space)
    case 5:return inkGarden(space)
    case 6:return tideGarden(space)
    default:throw new RangeError('No garden in room '+space.i)
  }
}
