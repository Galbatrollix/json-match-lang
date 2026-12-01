import {lexer} from "../../../main.ts"
import {parser} from "../../../main.ts"
import {compiler} from "../../../main.ts"
import {json} from "../../../main.ts"
import {match} from "../../../main.ts"



/**
	Makes a compiled expression from an expression string.
	Ignores all errors along the way - input is assumed to be correct.
*/
function unsafeCompiledExpressionFromString(exprString: string): compiler.CompiledExpression{
	const tokens = lexer.tokenizeExpressionString(exprString);
	const parsed = parser.parseExpressionTokens(tokens).parseTape;
	return compiler.compileExpression(parsed, tokens);
}

/** return true of result of match function is empty */
function matchResultEmpty(result: Readonly<Array<number>>): boolean {
	return result.length == 0;
}
/** returns true only if result of match function is length 1 and contains index 1 (root item)*/
function matchResultJustRoot(result: Readonly<Array<number>>): boolean {
	return result.length == 1 && result[0] == 1;
}

const singleJsonValues: Record<json.JsonValueKind, json.JsonLikeValue> = {
	[json.JsonValueKind.STRING]: "some string",
	[json.JsonValueKind.NUMBER]: 19.315,
	[json.JsonValueKind.TRUE]:   true,
	[json.JsonValueKind.FALSE]:  false,
	[json.JsonValueKind.NULL]:   null,
	[json.JsonValueKind.ARRAY]:  [],
	[json.JsonValueKind.OBJECT]: {},
};

const jsonPrimitiveKinds = [
	json.JsonValueKind.STRING,
	json.JsonValueKind.NUMBER,
	json.JsonValueKind.TRUE,
	json.JsonValueKind.FALSE,
	json.JsonValueKind.NULL,
] as const;
const jsonContainerKinds = [json.JsonValueKind.ARRAY, json.JsonValueKind.OBJECT] as const;

/**
	The following expression constraints are stored as strings and 
	constantly re-parsed when needed by tests. Its ok as they are rather small,
	shall not cause test performance issues 
	but if they do, can always parse once and save that instead.
*/
const primitiveValuePassingConstraints = [
	`#*`, `!#{} & !#[]`, `#string | #number | #boolean | #null`,
];

const containerValuePassingConstraints = [
	`!#*`, `#{} | #[]`, `!#string & !#number & !#true & !#false & !#null`,
];

const wildcardConstraints = ["*", "#{} | #[] | #*"];

const singleValuePassingConstraints: Record<
	json.JsonValueKind, Array<string>
> = Object.assign([], {
	[json.JsonValueKind.STRING]: [
		`#string`, `#"some string"`, `#* & !#number & !#boolean & !#null`,
	],
	[json.JsonValueKind.NUMBER]: [
		`#number`,`#19.315`, `#* & !#string & !#boolean & !#null`
	],
	[json.JsonValueKind.TRUE]: [
		`#true`, `#boolean & !#false`, 
	],
	[json.JsonValueKind.FALSE]:[
		`#false`, `#boolean & !#true`,
	],
	[json.JsonValueKind.NULL]:[
		`#null`, `#* & !#number & !#boolean & !#string`,
	],
	[json.JsonValueKind.ARRAY]:[
		`#[]`, `!#* & !#{}`,
	],
	[json.JsonValueKind.OBJECT]:[
		`#{}`, `!#* & !#[]`,
	],
});


/**
	Verifies whether wildcard value constraints match all json value kinds.
*/
export function matchTestWildcardConstraints(): boolean {
	for (const v of Object.values(singleJsonValues)){
		const tree = json.forgeJsonSyntaxTree(v)[0];
		for (const c of wildcardConstraints){
			const expr = unsafeCompiledExpressionFromString(c);
			const result = match.findMatchingJsonNodes(expr, tree);

			if (!matchResultJustRoot(result)) return false;			
		}
	}

	return true;
}

export function matchTestPrimitiveValues(): boolean {
	for (const kind of jsonPrimitiveKinds){
		const tree = json.forgeJsonSyntaxTree(singleJsonValues[kind])[0];

		// primitive constraints should match primitives
		for (const c of primitiveValuePassingConstraints){
			const expr = unsafeCompiledExpressionFromString(c);
			const result = match.findMatchingJsonNodes(expr, tree);
			
			if (!matchResultJustRoot(result)) {
				console.log(tree);

				console.log(singleJsonValues[kind]);
				console.log("HIT", result, c, kind);
				console.log(expr.constraints);
				for (const c of expr.constraints[0]){
					console.log(c.data);
				}
				return false;
			}
		}
		// container constraints should not match primitives
		for (const c of containerValuePassingConstraints){
			const expr = unsafeCompiledExpressionFromString(c);
			const result = match.findMatchingJsonNodes(expr, tree);
			
			if (!matchResultEmpty(result)) return false;
		}
		
	}
	
	return true;
}

export function matchTestContainerValues(): boolean {

	return true;
}