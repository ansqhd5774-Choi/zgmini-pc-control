// Local simulation uses the installed TypeScript parser; ZGMINI's locked version is not installed here.
import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),ts=require('typescript');
function includesOneDay(source){
 const ast=ts.createSourceFile('fixture.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 if(ast.parseDiagnostics.length)return false;
 const found=[];
 function visit(n){if((ts.isJsxSelfClosingElement(n)||ts.isJsxOpeningElement(n))&&n.tagName.getText(ast)==='MarketPeriodControls'){
  const props=n.attributes.properties;
  if(props.some(p=>ts.isJsxSpreadAttribute(p))){found.push(false);return;}
  const values=props.filter(p=>ts.isJsxAttribute(p)&&p.name.getText(ast)==='includeOneDay');
  found.push(values.length===1&&(!values[0].initializer||(ts.isJsxExpression(values[0].initializer)&&values[0].initializer.expression?.kind===ts.SyntaxKind.TrueKeyword)));
 }ts.forEachChild(n,visit);}
 visit(ast);return found.length===1&&found[0];
}
for(const [name,source,expected] of [
 ['old order','<MarketPeriodControls activeKey={period} includeOneDay />',true],
 ['new order','<MarketPeriodControls includeOneDay activeKey={period} />',true],
 ['additional property','<MarketPeriodControls includeOneDay disableOneDay={isDisabled} activeKey={period} />',true],
 ['explicit true','<MarketPeriodControls includeOneDay={true} />',true],
 ['false','<MarketPeriodControls includeOneDay={false} />',false],
 ['missing','<MarketPeriodControls activeKey={period} />',false],
 ['spread unresolved','<MarketPeriodControls includeOneDay {...other} />',false],
 ['duplicate property','<MarketPeriodControls includeOneDay includeOneDay={false} />',false],
 ['comment not code','// <MarketPeriodControls includeOneDay />\nconst n=1;',false],
 ['other component','<Other includeOneDay />',false]
])test('AST: '+name,()=>assert.equal(includesOneDay(source),expected));
