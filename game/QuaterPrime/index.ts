import {createPlugin} from "../../src/types";

const PRIME_TOLERANCE_SECONDS = 5;

const RANGE_START = Math.floor(Date.UTC(2026, 1, 11, 0, 0, 0) / 1000);
const RANGE_END = Math.floor(Date.UTC(2026, 1, 14, 0, 0, 0) / 1000);

function buildPrimeList(start: number, end: number): number[] {
	if (end < 2 || end < start) return [];
	const segStart = Math.max(start, 2);
	if (end < segStart) return [];
	const limit = Math.floor(Math.sqrt(end));
	const small = new Array(limit + 1).fill(true);
	small[0] = false;
	small[1] = false;
	for (let i = 2; i * i <= limit; i++) {
		if (!small[i]) continue;
		for (let j = i * i; j <= limit; j += i) {
			small[j] = false;
		}
	}
	const basePrimes: number[] = [];
	for (let i = 2; i <= limit; i++) {
		if (small[i]) basePrimes.push(i);
	}
	const size = end - segStart + 1;
	const segment = new Array(size).fill(true);
	for (const p of basePrimes) {
		let first = Math.max(p * p, Math.ceil(segStart / p) * p);
		for (let j = first; j <= end; j += p) {
			segment[j - segStart] = false;
		}
	}
	const primes: number[] = [];
	for (let i = 0; i < size; i++) {
		if (segment[i]) primes.push(segStart + i);
	}
	return primes;
}

const PRIME_LIST:Array<number> = buildPrimeList(RANGE_START, RANGE_END);

function findPrimeIndexAtOrAfter(timestamp:number):number{
	let left=0;
	let right=PRIME_LIST.length-1;
	let answer=-1;
	while(left <=right){
		const mid=Math.floor((left+right)/2);
		if(PRIME_LIST[mid]>=timestamp){
			answer=mid;
			right=mid-1;
		}else{
			left=mid+1;
		}
	}
	return answer;
}
export default createPlugin({
	name:"QuaterPrime",
	pid:"quater-prime",
	description:{
		before_solve:{
			content:`
你可以在任何时机提交。

你的作答根本无关紧要。
			`
		},
	},
	points:1,
	inputs:true,
	next:[
		{pid:"switch-and-transpose",description:"循规蹈矩解完两道谜题"},
	],
	bgm:"./Search II.mp3",
	checker(_ans,ctx){
		const now=Math.floor(Date.now()/1000);
		const storedLastSubmitIndex=ctx.gameStorage.get<number>("lastSubmitIndex");
		const storedPrimeCount=ctx.gameStorage.get<number>("primeCount")??0;
		const startSecond=now-PRIME_TOLERANCE_SECONDS;
		const startIndex=findPrimeIndexAtOrAfter(startSecond);
		let nextPrimeCount=storedPrimeCount;
		let nextLastSubmitIndex=storedLastSubmitIndex;
		if(startIndex===-1||PRIME_LIST[startIndex]>now){
			nextPrimeCount=0;
		}
		else if(nextPrimeCount>0){
			for(let i=startIndex;i <PRIME_LIST.length&&PRIME_LIST[i]<=now;i++){
				if(nextLastSubmitIndex!==undefined&&nextLastSubmitIndex!==null){
					if(i===nextLastSubmitIndex+1){
						nextLastSubmitIndex=i;
						nextPrimeCount=nextPrimeCount+1;
						break;
					}
					else if(i>nextLastSubmitIndex+1){
						nextPrimeCount=0;
						break;
					}
				}
				else{
					nextLastSubmitIndex=i;
					nextPrimeCount=1;
					break;
				}
			}
		}
		else{
			nextLastSubmitIndex=startIndex;
			nextPrimeCount=1;
		}
		ctx.gameStorage.set("lastSubmitIndex",nextLastSubmitIndex);
		ctx.gameStorage.set("primeCount",nextPrimeCount);
		switch(nextPrimeCount){
			case 1:
				ctx.msg("SimPrime");
				break;
			case 2:
				ctx.msg("BiPrime");
				break;
			case 3:
				ctx.msg("TerPrime");
				break;
			case 4:
				ctx.msg("QuaterPrime");
				return true;
				break;
			default:
				ctx.msg("NulliPrime");
		}
		return false;
	},
});
