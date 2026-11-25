export function feedbackIntervalDays(value){const n=Number(value);return Number.isFinite(n)&&n>=1?Math.min(90,Math.floor(n)):3}
export function feedbackDue({enabled=true,interval,last,visits,now=Date.now()}){return enabled!==false&&Number.isFinite(Number(last))&&Number(last)>0&&Number(visits)>=2&&now-Number(last)>=feedbackIntervalDays(interval)*86400000}
