import {createPlugin} from "../../src/types";
export default createPlugin({
	name:"Chain",
	pid:"chain",
	description:{
		before_solve:{
			mdv:{
				main:"App.vue",
				include:["./**/*"],
			},
		},
	},
	points:1,
	inputs:true,
	next:[
		{pid:"uno-rubik",description:"循规蹈矩解完四道谜题"},
	],
	bgm:"./My-head-spins.ogg",
	checker(ans,ctx){
		const regex=/^\s*noisy\s*shadows\s*in\s*the\s*horizon\s*$/i;
		return regex.test(ans);
	},
});
