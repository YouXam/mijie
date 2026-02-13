import {createPlugin} from "../../src/types";

export default createPlugin({
	name:"ReadItOverAndOverAgain",
	pid:"read-it-over-and-over-again",
	description:{
		before_solve:{
			mdv:{
				main:"App.vue",
				include:["./**/*"],
			},
		},
	},
	points:Infinity,
	inputs:false,
});
