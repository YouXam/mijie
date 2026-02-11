import {createPlugin} from "../../src/types";
export const answer:Array<Array<{
	id:string;
	pattern:RegExp
}>>=[
	[
		{id:"easter",pattern:/^\s*复活节\s*$/},
		{id:"halloween",pattern:/^\s*万圣节\s*$/},
		{id:"dragonBoat",pattern:/^\s*端午节\s*$/},
		{id:"valentine",pattern:/^\s*情人节\s*$/},
	],
	[
		{id:"springFestival",pattern:/^\s*春节\s*$/},
		{id:"christmas",pattern:/^\s*圣诞节\s*$/},
		{id:"qixi",pattern:/^\s*七夕节\s*$/},
		{id:"midAutumn",pattern:/^\s*中秋节\s*$/},
	],
	[
		{id:"lanternFestival",pattern:/^\s*元宵节\s*$/},
		{id:"laba",pattern:/^\s*腊八节\s*$/},
		{id:"qingming",pattern:/^\s*清明节\s*$/},
		{id:"chongyang",pattern:/^\s*重阳节\s*$/},
	],
];
export default createPlugin({
	name:"Festival",
	pid:"festival",
	description:{
		before_solve:{
			mdv:{
				main:"App.vue",
				include:["../**/*"],
			},
		},
	},
	points:1,
	inputs:answer.map((row,i)=>(
		row.map((item,j)=>({
			name:item.id,
			placeholder:`第${i+1}行第${j+1}列`,
		}))
	)).flat(),
	first:true,
	next:[
		{pid:"chain",description:"循规蹈矩解完五道谜题"},
		{pid:"color-blending",description:"一飞冲天直达最后一关"},
	],
	bgm:"./mus_papyrusboss.ogg",
	checker(ans, ctx) {
		const target = answer.flat();
		let errors = 0;
		for (let i = 0; i < target.length; i++) {
			if (!target[i].pattern.test(ans[target[i].id])) {
				errors++;
			}
		}
		if (errors > 0) {
			ctx.msg(`你还有${errors}处错误`);
			return false;
		}
		else {
			ctx.msg("Success!");
			return true;
		}
	},
});
