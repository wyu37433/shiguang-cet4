const days=[1,3,7,14,30]
export function schedule(last,ok,at){
 if(!ok)return {weak:true,stage:0,due:at+600000}
 if(last&&at<last.due)return last
 const ix=Math.min(last?.stage||0,days.length-1)
 return {weak:false,stage:ix+1,due:at+days[ix]*86400000}
}
