export function daylight(seconds:number){
 const t=seconds%1200
 return t<600?'day':t<780?'sunset':'night'
}
