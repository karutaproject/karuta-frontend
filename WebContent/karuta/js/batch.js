/* =======================================================
	Copyright 2025 - ePortfolium - Licensed under the
	Educational Community License, Version 2.0 (the "License"); you may
	not use this file except in compliance with the License. You may
	obtain a copy of the License at

	http://opensource.org/licenses/ECL-2.0

	Unless required by applicable law or agreed to in writing,
	software distributed under the License is distributed on an "AS IS"
	BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express
	or implied. See the License for the specific language governing
	permissions and limitations under the License.
   ======================================================= */

var g_xmlDoc = null;
var g_json = {};
var g_trees = {};
var g_noline = 0;
var g_actions = [];
var g_actions_list = [];
var g_current_node_uuid = null;
var g_users = {};
var g_userids = {};
var g_batch_error = [];
var g_batch_proxies_data = {};
//-----------------------

var jqueryBatchSpecificFunctions = {};
jqueryBatchSpecificFunctions['.resourceTextContains('] = ">asmResource[xsi_type!='context'][xsi_type!='nodeRes']>text[lang='#lang#']:contains(";
jqueryBatchSpecificFunctions['.resourceCodeContains('] = ">asmResource[xsi_type!='context'][xsi_type!='nodeRes']>code:contains(";
jqueryBatchSpecificFunctions['.resourceValueContains('] = ">asmResource[xsi_type!='context'][xsi_type!='nodeRes']>value:contains(";
jqueryBatchSpecificFunctions['.nodeLabelContains('] = ">asmResource[xsi_type='nodeRes']>label[lang='#lang#']:contains(";
jqueryBatchSpecificFunctions['.nodeCodeContains('] = ">asmResource[xsi_type='nodeRes']>code:contains(";
jqueryBatchSpecificFunctions['.resourceFilenameContains('] = ">asmResource[xsi_type!='context'][xsi_type!='nodeRes']>filename[lang='#lang#']:contains(";


//==================================
function initBatchVars()
//==================================
{
	g_xmlDoc = null;
	g_json = {};
	g_trees = {};
	g_noline = 0;
}

//-----------------------------------------------------------------------
//==================================
function replaceBatchVariable(text,node,withquote)
//==================================
{
	if (text!=undefined && text.indexOf("#lang#")>-1)
		text = text.replace(/#lang#/g,languages[LANGCODE]);
	if (text!=undefined && text.indexOf("###")>-1) {
		if (withquote==null)
			withquote = true;
		if (text!=undefined && text.indexOf('lastimported')>-1) {
			text = text.replaceAll('###lastimported-1###',"g_importednodestack[g_importednodestack.length-2]");
			text = text.replaceAll('###lastimported-2###',"g_importednodestack[g_importednodestack.length-3]");
			text = text.replaceAll('###lastimported###',"g_importednodestack[g_importednodestack.length-1]");
		}
		if (node!=null && node!=undefined && withquote && text.indexOf('###parentnode###')>-1)
			text = text.replaceAll('###parentnode###',"'"+$(node).parent().attr('id')+"'");
		if (node!=null && node!=undefined && withquote && text.indexOf('###currentnode###')>-1)
			text = text.replaceAll('###currentnode###',"'"+node.id+"'");
		if (node!=null && node!=undefined && withquote && text.indexOf('###currentcode###')>-1)
			text = text.replaceAll('###currentcode###',node.getCode());
		if (node!=null && node!=undefined && !withquote && text.indexOf('###currentnode###')>-1)
			text = text.replaceAll('###currentnode###',node.id);
		if (node!=null && node!=undefined && !withquote && text.indexOf('###currentcode###')>-1)
			text = text.replaceAll('###currentcode###',node.getCode());
		var n = 0;
		while (text!=undefined && text.indexOf("{###")>-1 && n<100) {
			var test_string = text.substring(text.indexOf("{###")+4); // test_string = abcd{###variable###}efgh.....
			var variable_name = test_string.substring(0,test_string.indexOf("###}"));
			if ( g_json[variable_name]!=undefined)
				text = text.replace("###"+variable_name+"###",  g_json[variable_name]);// text = text.replace("###"+variable_name+"###", g_json[variable_name]);
			else if (g_json.lines[g_noline][variable_name]!=undefined)
				text = text.replace("###"+variable_name+"###", g_json.lines["+g_noline+"][variable_name]);
			else if (g_variables[variable_name]!=undefined)
				text = text.replace("###"+variable_name+"###", g_variables[variable_name]);
			n++; // to avoid infinite loop
		}
		n = 0
		while (text!=undefined && text.indexOf("###")>-1 && n<100) {
			var test_string = text.substring(text.indexOf("###")+3); // test_string = abcd###variable###efgh.....
			var variable_name = test_string.substring(0,test_string.indexOf("###"));
			if (g_json[variable_name]!=undefined)
				text = text.replace("###"+variable_name+"###", g_json[variable_name]);
			else if (g_json.lines[g_noline][variable_name]!=undefined)
				text = text.replace("###"+variable_name+"###", g_json.lines[g_noline][variable_name]);
			else if (g_variables[variable_name]!=undefined)
				text = text.replace("###"+variable_name+"###", g_variables[variable_name]);
			if (text.indexOf("[")>-1) {
				var variable_value = variable_name.substring(0,variable_name.indexOf("["))
				var i = text.substring(text.indexOf("[")+1,text.indexOf("]"));
				i = replaceVariable(i);
				if (g_variables[variable_value]!=undefined && g_variables[variable_value].length>=i)
					text = g_variables[variable_value][i];
			}
			n++; // to avoid infinite loop
		}
	}
	return text.trim();
}
//-----------------------------------------------------------------------

//==================================
function getTxtvals(node,cleancode)
//==================================
{
	var str = getTxtvalsWithoutReplacement(node);
	str = replaceBatchVariable(str.trim());
	if (cleancode!=null && cleancode) // ne pas faire cleancode pour les usagers avec un @ et pour les textes avec un &
		str = cleancode(str);
	return str;
}

//==================================
function b_replaceVariable(text)
//==================================
{
	if (text.indexOf("//")>-1)
		text = eval("g_json."+text.substring(2));
	return text;
}

//==================================
function getTxtvalsWithoutReplacement(node)
//==================================
{
	var str = "";
	var txtvals = $("txtval",node);
	for (var i=0; i<txtvals.length; i++){
		var select = $(txtvals[i]).attr("select");
		var text = "";
		if (select!=undefined && select!="") {
			var fct = null;
			//---------- function ---
			if (select.indexOf('function(')>-1) {
				fct = select.substring(9,select.indexOf(','))
				select = select.substring(select.indexOf(',')+1,select.indexOf(')'))
			}			
			//---------- text ------
			if (select.indexOf("//")>-1) {
				if (select=="//today")
					text = "@" + new Date().toLocaleString();
				else if (select=="//today_milli")
					text = "@" + Date.now();
				else
					text = eval("g_json."+select.substring(2));
			} else if (select.indexOf("/")>-1 && select.indexOf("##")<0) {
				text = eval("g_users['"+select.substring(1)+"']");
			} else if (select.indexOf("##")>-1)
				text = replaceVariable(select);
			else
				text = eval("g_json.lines["+g_noline+"]."+select);
			//---------- function ---
			if (fct!=null) {
				if (select.indexOf("###")>-1)
				select = replaceBatchVariable(select);
				text = eval(fct+"('"+select+"')");
			}
			//-------------
		} else {
			text = $(txtvals[i]).text();
			//---------- function ---
			if (text.indexOf('function(')>-1) {
				const fct = text.substring(9,text.indexOf(','))
				text = text.substring(text.indexOf(',')+1,text.indexOf(')'));
				text = replaceBatchVariable(text);
				try {
					text = eval(fct+"('"+text+"')");
				}
				catch(err) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR </span> "+err.message);
				}
			} else if (text.indexOf('function:')>-1) {
				text = replaceBatchVariable(text.substring(9));
				try {
					text = eval(text);
				}
				catch(err) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR - </span> "+err.message);
				}
			} else if (text=="//today") {
				text = new Date().toLocaleString();
			} else if (select=="//today_milli") {
					text = Date.now();
			} else if (text.indexOf('numline()')>-1) {
				text = text.replace(/numline()/g,g_noline);
				text = eval(text);
			}
		}
		str += text;
	}
	return str.trim();
}

//==================================
function getvarvals(node)
//==================================
{
	var str = "";
	if ($("varval",node).length>0) {
		var txtvarval = $("varval",node).text();
		var items = txtvarval.split("|");
		for (var i=0; i<items.length; i++){
			var text = "";
			if (items[i]!=undefined && items[i]!="") {
				var fct = null;
			//---------- function ---
				if (items[i].indexOf('function(')>-1) {
					fct = items[i].substring(9,items[i].indexOf(','));
					items[i] = items[i].substring(items[i].indexOf(',')+1,items[i].indexOf(')'));
				}
			//---------- text ---
				if (select.indexOf("//")>-1) {
					if (select=="//today")
						text = new Date().toLocaleString();
					else if (select=="//today_milli")
						text = Date.now();
					else
						text = eval("g_json."+select.substring(2));
				} else if (items[i].indexOf("/")>-1)
					text = eval("g_json.lines["+g_noline+"]."+items[i].substring(1));
				else 
					text = items[i];
			//---------- function ---
				if (fct!=null)
					text = eval(fct+"('"+text+"')");
			//---------- numline ---
				if (text!=undefined && text.indexOf('numline()')>-1) {
					text = text.replace(/numline()/g,g_noline);
					text = eval(text);
				}
			}
			str += text;
		}
	}
	return replaceVariable(str.trim()).trim();
}

//==================================
function getTest(test)
//==================================
{
	for (fct in jqueryBatchSpecificFunctions) {
		if (test.indexOf(fct)>-1 && test.indexOf("value':'")<0) {
			test = ".has(\"" + test.replace(fct,jqueryBatchSpecificFunctions[fct]) + "\")";
			if (test.indexOf("#lang#")>-1)
				test = test.replace(/#lang#/g,languages[LANGCODE]);
		}
	}
	return test.trim();
}

//==================================
function getTargetUrl(node)
//==================================
{
	let url = "";
	const select = $(node).attr("select");
	const idx = select.lastIndexOf(".");
	let semtag = replaceBatchVariable(replaceVariable(select.substring(idx+1)));
	let treeref = select.substring(0,idx);
	let elt = select.substring(select.indexOf(".")+1,select.lastIndexOf("."));
	if (treeref.indexOf('#current_node')>-1) {
		treeref = treeref.substring(0,treeref.indexOf(".#"));
		semtag = '#current_node';
	}
	if (treeref.indexOf('#lastimported')>-1  || treeref.indexOf('#last_imported')>-1) {
		treeref = treeref.substring(0,treeref.indexOf(".#"));
		semtag = '#lastimported';
	}
	if (semtag=='#current_node')
		if (treeref!="")
			url = serverBCK_API+"/nodes/node/"+g_trees[treeref].currentnode[g_trees[treeref].currentnode.length-1]; // ref-currentnode
		else
			url = serverBCK_API+"/nodes/node/"+g_current_node_uuid; // currentnode
	else if (semtag=='#lastimported' || treeref.indexOf('#last_imported')>-1)
			url = serverBCK_API+"/nodes/node/"+g_trees[treeref].lastimported[g_trees[treeref].lastimported.length-1]; // ref-lastimported
	else if (semtag=='#uuid') {
		if (treeref.indexOf("//")>-1)
			treeref = eval("g_json."+treeref.substring(2));
		else if (treeref.indexOf("/")>-1)
			treeref = eval("g_json.lines["+g_noline+"]."+treeref.substring(1));
		else if (treeref.indexOf("##")>-1)
			treeref = replaceBatchVariable(replaceVariable(treeref));
		url = serverBCK_API+"/nodes/node/"+treeref;
	} else if (treeref.indexOf("#")>-1 && treeref.indexOf("#currentnode")<0)
		url = serverBCK_API+"/nodes?portfoliocode=" + treeref.substring(1) + "&semtag="+semtag;	
	else
		url = serverBCK_API+"/nodes?portfoliocode=" + g_trees[treeref].code + "&semtag="+semtag; // ref-tag
	return url;
}

//==================================
function getTreef(node)
//==================================
{
	var select = $(node).attr("select");
	return select.substring(0,select.lastIndexOf("."));
}

//==================================
function getSemtag(node)
//==================================
{
	var select = $(node).attr("select");
	var idx = select.lastIndexOf(".");
	var semtag = select.substring(idx+1);
	return semtag;
}

//==================================
function getSource(node)
//==================================
{
	var select = $("source",node).text();
	return select.substring(select.lastIndexOf(".")+1);
}

//==================================
function getSourceUrl(node)
//==================================
{
	var url = "";
	var select = $("source",node).text();
	var idx = select.lastIndexOf(".");
	var treeref = select.substring(0,idx);
	const semtag = replaceBatchVariable(replaceVariable(select.substring(idx+1)));
	if (semtag=='#current_node')
		if (treeref!="")
			url = serverBCK_API+"/nodes/node/"+g_trees[treeref].currentnode[g_trees[treeref].currentnode.length-1];
		else
			url = serverBCK_API+"/nodes/node/"+g_current_node_uuid;
	else if (semtag=='#uuid') {
		if (treeref.indexOf("//")>-1)
			treeref = eval("g_json."+treeref.substring(2));
		else if (treeref.indexOf("/")>-1)
			treeref = eval("g_json.lines["+g_noline+"]."+treeref.substring(1));
		else if (treeref.indexOf("##")>-1)
			treeref = replaceVariable(treeref);
		if (treeref!='#none')
			url = serverBCK_API+"/nodes/node/"+treeref;
	} else if (treeref.indexOf("#")>-1)
		url = serverBCK_API+"/nodes?portfoliocode=" + treeref.substring(1) + "&semtag="+semtag;	
	else
		url = serverBCK_API+"/nodes?portfoliocode=" + g_trees[treeref].code + "&semtag="+semtag;
	return url;
}

//==================================
function evalTest(test,nodes)
//==================================
{
	test = replaceBatchVariable(test);
	if (test.indexOf("'value':")<0)
		test = getTest(test);
	for (let i=0;i<nodes.length;i++){
		let nodeid = $(nodes[i]).attr("id");
		$.ajax({
			async : false,
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/nodes/node/"+nodeid,
			success : function(data) {
				nodes[i] = $(":root",data)[0];
			}
		});
	}
	return eval("$(nodes)"+test);
}
//==================================
function getTargetNodes(node,data,teststr,error)
//==================================
{
	if (error==null)
		error = true;
	let nodes = new Array();
	let semtag = getSemtag(node);
	semtag = replaceBatchVariable(replaceVariable(semtag));
	//--------------------------
	if (semtag=="#current_node" || semtag=="#lastimported" ||data==undefined || data==null || getTreef(node)!="") {
		let url = getTargetUrl(node);
		$.ajax({
			async : false,
			type : "GET",
			dataType : "xml",
			url : url,
			semtag : semtag,
			success : function(data) {
				if (this.url.indexOf('/node/')>-1) {  // get by uuid
					if (getTreef(node).indexOf('#current_node')>-1 || getTreef(node).indexOf('#lastimported')>-1) {
						nodes = $("*:has(>metadata[semantictag*='"+this.semtag+"'])",data)
					} else {
						let results = $('*',data);
						nodes[0] = results[0];
					}
				} else {							// get by code and semtag
					nodes = $("node",data);
				}
			},
			error : function(data) {
			}
		});
	} else {
		nodes = $("*:has(>metadata[semantictag*='"+semtag+"'])",data).addBack("*:has(>metadata[semantictag*='"+semtag+"'])");
	}
	//----------Test ----------
	let test = $(node).attr(teststr);
	if (test!=undefined && test!="" && nodes.length>0) {
		nodes = evalTest(test,nodes);
	}
	return nodes;
}

//==================================
function getSourceNodes(node,data,teststr)
//==================================
{
	let nodes = new Array();
	var semtag = getSource(node);
	semtag = replaceBatchVariable(replaceVariable(semtag));
	//--------------------------
	if (semtag=="#current_node" || data==undefined || data==null) {
		let url = replaceBatchVariable(getSourceUrl(node));
		$.ajax({
			async : false,
			type : "GET",
			dataType : "xml",
			url : url,
			success : function(data) {
				if (this.url.indexOf('/node/')>-1) {  // get by uuid
					let results = $('*',data);
					nodes[0] = results[0];
				} else {							// get by code and semtag
					nodes = $("node",data);
				}
			},
			error : function(data) {
					$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR -- type: "+type+"</span>");
			}
		});
	} else {
		nodes = $("*:has(>metadata[semantictag*='"+semtag+"'])",data).addBack("*:has(>metadata[semantictag*='"+semtag+"'])");
	}
	//----------Test ----------
	if (teststr!=undefined) {
		let test = $(node).attr(teststr);
		if (test!=undefined) {
			nodes = evalTest(test,nodes);
		}
	}
	return nodes;
}
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//================================================
function processAll(model_code,portfoliologcode)
//=================================================
{
	$.ajaxSetup({async: false});
	$("#batchend").html("<div style='margin-left:200px'>"+karutaStr[languages[LANGCODE]]['batch-wait']+"</div>");
	var actions_list = $("model",g_xmlDoc).children();//	alert("==========================================\r\n"+karutaStr[languages[LANGCODE]]['batch-wait']+"\r\n==========================================");
	processActions(0,actions_list,portfoliologcode);
}

//=================================================
function processActions(i,list,portfoliologcode)
//=================================================
{
	if (i<list.length) {
		var actiontype = $(list[i]).prop("nodeName");
		var actionnode = list[i];
		if (actiontype=='for-each-line') {
			processLine(0,actionnode,i,list,portfoliologcode);
		} else {
//			$("#batch-log").append("<br>------------- "+actiontype+" -----------------");
			setTimeout(function(){$("#batch-log").append("<br>------------- "+actiontype+" -----------------");g_actions[actiontype](actionnode)},0);
			previous_action = actiontype;
			i++;
//			processActions(i,list,portfoliologcode);
			setTimeout(processActions,0,i,list,portfoliologcode);
		}
	} else {
		$("#batch-log").append("<br><br>============================ THIS IS THE END ===============================<br><br>");
		$("#batchend").html("<span style='margin-left:200px;background-color:green;color:white;font-size:200%;padding:10px'> THIS IS THE END </span>");
		$("#wait-window").modal('hide');
		$("#message-window").hide();
		$('#edit-window-body').animate({ scrollTop: 9999 }, 'slow');
		//--------------------
		if (portfoliologcode!="")
			saveLog(model_code,portfoliologcode,$("#batch-log").html());
		//--------------------
		if (g_execbatch) { // after creation of portfolio
			window.location.reload();
		}
	}
};

//=================================================
function processLine(j,actionnode,i,list,portfoliologcode)
//=================================================
{
	if (j<g_json.lines.length){
		$("#batch-log").append("<br>================ LINE "+(g_noline+1)+" =============================");
		$("#batchlinenumber").html((g_noline+1)+"/"+g_json.lines.length);
		processListActions($(actionnode).children());
		j++;
		$("#progressbar").attr("value",j/(g_json.lines.length));
		g_noline = j;
//		processLine(j,actionnode,i,list,portfoliologcode)
		setTimeout(processLine,0,j,actionnode,i,list,portfoliologcode);
	} else {
		i++;
//		processActions(i,list,portfoliologcode);
		setTimeout(processActions,0,i,list,portfoliologcode);		
	}
}
//=================================================
function processListActions(list)
//=================================================
{
	for (let i=0; i<list.length; i++){
		var actiontype = $(list[i]).prop("nodeName");
		var actionnode = list[i];
		if (actiontype!='for-each-line') {
			$("#batch-log").append("<br>------------- "+actiontype+" -----------------");
//			setTimeout(g_actions[actiontype],0,actionnode);
			g_actions[actiontype](actionnode);
			previous_action = actiontype; j =0
		}
		if (actiontype=='for-each-line') {
			let j = 0;
			processLine(j,actionnode);
		}
	}
};

//=================================================
g_actions['if-then-else'] = function (node)
//=================================================
{
	var if_action = $('if-part',node).children()[0]; // only one action in test
	var then_actions = $($('>then-part',node)[0]).children();
	var else_actions = $($('>else-part',node)[0]).children();
	var actiontype = $(if_action).prop("nodeName");
	var actionnode = if_action;
	$("#batch-log").append("<br>================ IF ===============================");			
	if (g_actions[actiontype](actionnode)){
		$("#batch-log").append("<br>================ THEN =============================");			
		processListActions(then_actions);
	}
	else {
		$("#batch-log").append("<br>================ ELSE =============================");			
		processListActions(else_actions);
	}
	$("#batch-log").append("<br>================ END IF ============================");			
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//---------------------------FOR EACH TREE ------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['for-each-tree'] = function (node)
//=================================================
{
	let code = cleanCode(getTxtvals($(">code",node)),true);
	const label = getTxtvals($(">label",node));
	//------------------------------------
	if (code.startsWith('code=')) {
		code = code.substring(5);
		const url = serverBCK_API+"/portfolios/portfolio/code/" + code;
		$.ajax({
			async: false,
			type : "GET",
			dataType : "xml",
			url : url,
			success : function(data) {
				const tree = $("portfolio", data);
				const portfolio = {
					id : $(tree).attr("id"),
					code: $("code",$("asmRoot>asmResource[xsi_type='nodeRes']",tree)).text(),
					label: $("label[lang='"+LANG+"']",$("asmRoot>asmResource[xsi_type='nodeRes']",tree)).text(),
					currentnode: [], // current node stack
					lastimported: [], // imported node stack
				}
				g_variables['treeid'] = portfolio.id;
				g_variables['treecode'] = portfolio.code;
				g_variables['treelabel'] = portfolio.label;
				const treeref = $(node).attr('id');
				g_trees[treeref] = portfolio;
				$("#batch-log").append("<br>------------- current-tree -----------------");
				$("#batch-log").append("<br>- tree selected - code:"+portfolio.id+" - portfolioid:"+portfolio.code+" Label:"+portfolio.label);
				processListActions($(">actions",node).children());
			}
		});

		
	} else if (code.startsWith("folder=")) {
		code = code.substring(7);
		const url1 = serverBCK_API+"/portfolios?active=1&search="+code;
		$.ajax({
			async: false,
			type : "GET",
			dataType : "xml",
			url : url1,
			code : code,
			success : function(data) {
				let nb = 0;
				const trees = $("portfolio",data);
				for (var i=0; i<trees.length; i++){
					let selected = false;
					const portfolio = {
						id : $(trees[i]).attr("id"),
						code: $("code",$("asmRoot>asmResource[xsi_type='nodeRes']",trees[i])).text(),
						label: $("label[lang='"+LANG+"']",$("asmRoot>asmResource[xsi_type='nodeRes']",trees[i])).text(),
						currentnode: [], // current node stack
						lastimported: [], // imported node stack
					}
					g_variables['treeid'] = portfolio.id;
					g_variables['treecode'] = portfolio.code;
					g_variables['treelabel'] = portfolio.label;
					const treeref = $(node).attr('id');
					if (portfolio.code.indexOf(".")<0) {
						g_trees[treeref] = portfolio;
						selected = true;
					}
					if (selected) {
						nb++;
						$("#batch-log").append("<br>------------- current-tree -----------------");
						$("#batch-log").append("<br>- tree selected - code:"+portfolio.id+" - portfolioid:"+portfolio.code+" Label:"+portfolio.label);
						processListActions($(">actions",node).children());
					}
				}
				$("#batch-log").append("<br> Number of trees :"+nb);
			}
		});
	} else { 
		const url1 = serverBCK_API+"/portfolios?active=1&search="+code;
		$.ajax({
			async: false,
			type : "GET",
			dataType : "xml",
			url : url1,
			code : code,
			success : function(data) {
				let nb = 0;
				const trees = $("portfolio",data);
				for (var i=0; i<trees.length; i++){
					let selected = false;
					const portfolio = {
						id : $(trees[i]).attr("id"),
						code: $("code",$("asmRoot>asmResource[xsi_type='nodeRes']",trees[i])).text(),
						label: $("label[lang='"+LANG+"']",$("asmRoot>asmResource[xsi_type='nodeRes']",trees[i])).text(),
						currentnode: [], // current node stack
						lastimported: [], // imported node stack
					}
					g_variables['treeid'] = portfolio.id;
					g_variables['treecode'] = portfolio.code;
					g_variables['treelabel'] = portfolio.label;
					const treeref = $(node).attr('id');
					if (label!="") {
						if (portfolio.label.indexOf(label)>-1) {
							g_trees[treeref] = portfolio;
							selected = true;
						}
					
					} else {
						g_trees[treeref] = portfolio;
						selected = true;
					}
					if (selected) {
						nb++;
						$("#batch-log").append("<br>------------- current-tree -----------------");
						$("#batch-log").append("<br>- tree selected - code:"+portfolio.id+" - portfolioid:"+portfolio.code+" Label:"+portfolio.label);
						processListActions($(">actions",node).children());
					}
				}
				$("#batch-log").append("<br> Number of trees :"+nb);
			}
		});
	}
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//---------------------------FOR EACH USER ------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------


//==================================
g_actions['for-each-user'] = function (node)
//==================================
{
	var username = getTxtvals($("username",node));
	var email = getTxtvals($("email",node));
	if (username!="")
		$.ajax({
			async: false,
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/users?username="+username,
			success : function(data) {
				UIFactory["User"].parse(data);
				for ( var j = 0; j < UsersActive_list.length; j++) {
					var username = UsersActive_list[j].username_node.text();
					var userref = $(node).attr('id');
					g_users[userref] = username;
			$("#batch-log").append("<br>------------- current-user -----------------");
					$("#batch-log").append("<br>- user selected - username:"+username);
					processListActions($(">actions",node).children());
						//------------------------------------
				}
			}
		});
	else
		$.ajax({
			async: false,
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/users?email="+email,
			success : function(data) {
				UIFactory["User"].parse(data);
				for ( var j = 0; j < UsersActive_list.length; j++) {
					var username = UsersActive_list[j].username_node.text();
					var userref = $(node).attr('id');
					g_users[userref] = username;
					$("#batch-log").append("<br>- user selected - username:"+username);
					processListActions($(">actions",node).children());
						//------------------------------------
				}
			}
		});
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------------ User -----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------


//=================================================
g_actions['create-user'] = function createUser(node)
//=================================================
{
	var ok = false;
	var identifier = getTxtvals($("identifier",node));
	var lastname = getTxtvals($("lastname",node));
	var firstname = getTxtvals($("firstname",node));
	var email = getTxtvals($("email",node));
	var designer = getTxtvals($("designer",node));
	var sharer = getTxtvals($("sharer",node));
	var password = getTxtvals($("password",node));
	var other = getTxtvals($("other",node));
	if (designer==undefined || designer=='')
		designer ='0';
	//---- get userid ----------
	var userid = "";
	var url = serverBCK_API+"/users/user/username/"+identifier;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		success : function(data) {
			userid = data;
			$("#batch-log").append("<br>- user already defined("+userid+") - identifier:"+identifier+" lastname:"+lastname+" firstname:"+firstname);
			var xml = "";
			xml +="<?xml version='1.0' encoding='UTF-8'?>";
			xml +="<user>";
			xml +="	<username>"+identifier+"</username>";
			xml +="	<lastname>"+lastname+"</lastname>";
			xml +="	<firstname>"+firstname+"</firstname>";
			xml +="	<email>"+email+"</email>";
			if (password!="")
				xml +="	<password>"+password+"</password>"; 
			xml +="	<active>1</active>";
			xml +="	<other>"+other+"</other>";
			xml +="	<admin>0</admin>";
			xml +="	<designer>"+designer+"</designer>";
			xml +="	<sharer>"+sharer+"</sharer>";
			xml +="</user>";
			var url = serverBCK_API+"/users/user/"+userid;
			$.ajax({
				async : false,
				type : "PUT",
				contentType: "application/xml; charset=UTF-8",
				dataType : "text",
				url : url,
				data : xml,
				success : function(data) {
					userid = data;
					ok = true;
					$("#batch-log").append("<br>- user updated("+userid+") - identifier:"+identifier+" lastname:"+lastname+" firstname:"+firstname);
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR 1</span> in create/update-user ("+userid+") - identifier:"+identifier+" lastname:"+lastname+" firstname:"+firstname);					
				}
			});
			},
		error : function(data) {
			var xml = "";
			xml +="<?xml version='1.0' encoding='UTF-8'?>";
			xml +="<users>";
			xml +="<user>";
			xml +="	<username>"+identifier+"</username>";
			xml +="	<lastname>"+lastname+"</lastname>";
			xml +="	<firstname>"+firstname+"</firstname>";
			xml +="	<email>"+email+"</email>";
			xml +="	<password>"+password+"</password>";
			xml +="	<active>1</active>";
			xml +="	<other>"+other+"</other>";
			xml +="	<admin>0</admin>";
			xml +="	<designer>"+designer+"</designer>";
			xml +="	<sharer>"+sharer+"</sharer>";
			xml +="</user>";
			xml +="</users>";
			var url = serverBCK_API+"/users";
			$.ajax({
				async : false,
				type : "POST",
				contentType: "application/xml; charset=UTF-8",
				dataType : "text",
				url : url,
				data : xml,
				success : function(data) {
					userid = data;
					if ($("user",data).length==0) {
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR 2</span> in create-user ("+userid+") - identifier:"+identifier+" lastname:"+lastname+" firstname:"+firstname);					
					} else {
						ok = true;
						$("#batch-log").append("<br>- user created("+userid+") - identifier:"+identifier+" lastname:"+lastname+" firstname:"+firstname);
					}
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR 3</span> in create-user ("+userid+") - identifier:"+identifier+" lastname:"+lastname+" firstname:"+firstname);					
				}
			});
		}
	});
	if (!ok) g_batch_error.push("create-user");
	return ok;
};

//=================================================
function updateUserAttribute(data,attribute,value)
//=================================================
{
		if (value!="" && $(attribute,data).text()!=value) {
		$(attribute,data).text(value);
	}
}

//=================================================
g_actions['update-user'] = function (node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var identifier = getTxtvals($("identifier",node));
	var lastname = getTxtvals($("lastname",node));
	var firstname = getTxtvals($("firstname",node));
	var email = getTxtvals($("email",node));
	var designer = getTxtvals($("designer",node));
	var sharer = getTxtvals($("sharer",node));
	var password = getTxtvals($("password",node));
	var other = getTxtvals($("other",node));
	if (designer==undefined || designer=='')
		designer ='0';
	//---- get userid ----------
	var userid = "";
	var url = serverBCK_API+"/users?username="+identifier;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		success : function(data) {
			userid = $('user',data).attr('id');
			oldlastname = $('lastname',data).text();
			oldfirstname = $('firstname',data).text();
			oldemail = $('email',data).text();
			olddesigner = $('designer',data).text();
			oldsharer = $('sharer',data).text();
			oldother = $('other',data).text();
			var xml = "";
			xml +="<?xml version='1.0' encoding='UTF-8'?>";
			xml +="<user>";
			xml +="	<username>"+identifier+"</username>";
			if (lastname!='')
				xml +="	<lastname>"+lastname+"</lastname>";
			else
				xml +="	<lastname>"+oldlastname+"</lastname>";
			if (firstname!='')
				xml +="	<firstname>"+firstname+"</firstname>";
			else
				xml +="	<firstname>"+oldfirstname+"</firstname>";
			if (email!='')
				xml +="	<email>"+email+"</email>";
			else
				xml +="	<email>"+oldemail+"</email>";
			if (password!="")
				xml +="	<password>"+password+"</password>"; 
			xml +="	<prevpass>"+USER.password+"</prevpass>"; 
			xml +="	<active>1</active>";
			if (other!='')
				xml +="<other>"+other+"</other>";
			else
				xml +="<other>"+oldother+"</other>";
			xml +="	<admin>0</admin>";
			if (designer!='')
				xml +="	<designer>"+designer+"</designer>";
			else
				xml +="	<designer>"+olddesigner+"</designer>";
			if (sharer!='')
				xml +="	<sharer>"+sharer+"</sharer>";
			else
				xml +="	<sharer>"+oldsharer+"</sharer>";
			xml +="</user>";
			var url = serverBCK_API+"/users/user/"+userid;
			$.ajax({
				async : false,
				type : "PUT",
				contentType: "application/xml; charset=UTF-8",
				dataType : "text",
				url : url,
				data : xml,
				success : function(data) {
					userid = data;
					ok = true;
					$("#batch-log").append("<br>- user updated("+userid+") - identifier:"+identifier+" lastname:"+lastname+" firstname:"+firstname);
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR 1</span> in update-user ("+userid+") - identifier:"+identifier+" lastname:"+lastname+" firstname:"+firstname);					
				}
			});
			},
		error : function(data) {
			if (error)
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR 1</span> in update-user ("+userid+") - identifier:"+identifier+" lastname:"+lastname+" firstname:"+firstname);					
			else
				$("#batch-log").append("<br>- user NOT updated("+userid+") - identifier:"+identifier+" lastname:"+lastname+" firstname:"+firstname);
		}
	});
	if (!ok) g_batch_error.push("update-user");
	return ok;
};

//=================================================
g_actions['delete-user'] = function deleteUser(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var identifier = getTxtvals($("identifier",node));
	var userref = $(node).attr("select");
	if (userref!=="")
		identifier = g_users[userref];
	if (identifier.startsWith("@"))
		identifier = identifier.substring(1);
	//---- get userid ----------
	var userid = "";
	var url = serverBCK_API+"/users/user/username/"+identifier;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		success : function(data) {
			userid = data;
			var url = serverBCK_API+"/users/user/" + userid;
			$.ajax({
				async : false,
				type : "DELETE",
				dataType : "text",
				url : url,
				data : "",
				success : function(data) {
					ok = true;
					$("#batch-log").append("<br>- user deleted("+userid+") - identifier:"+identifier);
				}
			});
		},
		error : function(data) {
			if (error)
				$("#batch-log").append("<br>- <span class='danger'>ERROR</span> user does not exist - identifier:"+identifier);
			else
				$("#batch-log").append("<br>- user does not exist - identifier:"+identifier);
		}
	});
	if (!ok && error) g_batch_error.push("delete-user");
	return ok;
}

//=================================================
g_actions['inactivate-user'] = function inactivateUser(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var identifier = getTxtvals($("identifier",node));
	var userref = $(node).attr("select");
	if (userref!=="")
		identifier = g_users[userref];
	if (identifier.startsWith("@"))
		identifier = identifier.substring(1);
	//---- get userid ----------
	var userid = "";
	$.ajax({
		async : false,
		type : "GET",
		contentType: "application/xml",
		dataType : "text",
		url : serverBCK_API+"/users/user/username/"+identifier,
		success : function(data) {
			userid = data;
			$.ajax({
				async : false,
				type : "GET",
				contentType: "application/xml",
				dataType : "xml",
				url : serverBCK_API+"/users/user/" + userid,
				success : function(data) {
					$("active",data).text('0');
					data = xml2string(data);
					$.ajax({
						async : false,
						type : "PUT",
						dataType : "text",
						url : serverBCK_API+"/users/user/" + userid,
						data : data,
						success : function(data) {
							ok = true;
							$("#batch-log").append("<br>- user inactivated ("+userid+") - identifier:"+identifier);
						},
						error : function(data) {
							$("#batch-log").append("<br>- <span class='danger'>ERROR</span> cannot inactivate user - identifier:"+identifier);
						}
					});
				},
				error : function(data) {
					$("#batch-log").append("<br>- <span class='danger'>ERROR</span> cannot get user info - identifier:"+identifier);
				}

			});
		},
		error : function(data) {
			if (error)
				$("#batch-log").append("<br>- NOT FOUND <span class='danger'>ERROR</span> user does not exist - identifier:"+identifier);
			else
				$("#batch-log").append("<br>- user does not exist - identifier:"+identifier);
		}
	});
	if (!ok && error) g_batch_error.push("inactivate-user");
	return ok;
}

///=================================================
g_actions['activate-user'] = function activateUser(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var identifier = getTxtvals($("identifier",node));
	var userref = $(node).attr("select");
	if (userref!=="")
		identifier = g_users[userref];
	if (identifier.startsWith("@"))
		identifier = identifier.substring(1);
	//---- get userid ----------
	var userid = "";
	var url = serverBCK_API+"/users/user/username/"+identifier;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		success : function(data) {
			userid = data;
			var url = serverBCK_API+"/users/user/" + userid;
			$.ajax({
				async : false,
				type : "GET",
				contentType: "application/xml",
				dataType : "xml",
				url : url,
				success : function(data) {
					$("active",data).text('1');
					data = xml2string(data);
					$.ajax({
						async : false,
						type : "PUT",
						dataType : "text",
						url : url,
						data : data,
						success : function(data) {
							ok = true;
							$("#batch-log").append("<br>- user actived ("+userid+") - identifier:"+identifier);
						},
						error : function(data) {
							$("#batch-log").append("<br>- <span class='danger'>ERROR</span> cannot activate user - identifier:"+identifier);
						}
					});
				},
				error : function(data) {
					$("#batch-log").append("<br>- <span class='danger'>ERROR</span> cannot get user info - identifier:"+identifier);
				}

			});
		},
		error : function(data) {
			if (error)
				$("#batch-log").append("<br>- NOT FOUND <span class='danger'>ERROR</span> user does not exist - identifier:"+identifier);
			else
				$("#batch-log").append("<br>- user does not exist - identifier:"+identifier);
		}
	});
	if (!ok && error) g_batch_error.push("activate-user");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//-------------------------------- User Group ---------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['create-usergroup'] = function CreateUserGroup(node)
//=================================================
{
	var ok = false;
	var usergroup = getTxtvals($("usergroup",node));
	var url = serverBCK_API+"/usersgroups?label="+usergroup;
	$.ajax({
		async : false,
		type : "POST",
		contentType: "application/xml; charset=UTF-8",
		dataType : "text",
		url : url,
		success : function(data) {
			ok = true;
			get_list_usergroups();
			$("#batch-log").append("<br>- usergroup created - label:"+usergroup);
		},
		error : function(data) {
			ok = true;
			$("#batch-log").append("<br>- *** already defined - label:"+usergroup);
		}
	});
	if (!ok) g_batch_error.push('create-usergroup');
	return ok;
}

//=================================================
g_actions['join-usergroup'] = function JoinUserGroup(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var user = getTxtvals($("user",node));
	var usergroup = getTxtvals($("usergroup",node));
	usergroup = decodeURI(usergroup);
	if (usergroup.startsWith("@"))
		usergroup = usergroup.substring(1);
	if (user.startsWith("@"))
		user = user.substring(1);
	//---- get userid ----------
	var url = serverBCK_API+"/users/user/username/"+user;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		success : function(data) {
			var user_id = data;
			//---- get usergroupid ----------
			var groupid = "";
			var url = serverBCK_API+"/usersgroups";
			$.ajax({
				async : false,
				type : "GET",
				contentType: "text/html",
				dataType : "text",
				url : url,
				success : function(data) {
					var groups = $("group",data);
					for (var k=0;k<groups.length;k++){
						if ($('label',groups[k]).text()==usergroup|| $(groups[k]).attr("id")==usergroup)
							groupid = $(groups[k]).attr("id");
					}
					if (groupid=="") {
						if (error)
							$("#batch-log").append("<br>- <span class='danger'>ERROR 1</span> in JoinUserGroup - usergroup:"+usergroup+" NOT FOUND - user:"+user);
						else
							$("#batch-log").append("<br>- <span>PB 1</span> in JoinUserGroup - usergroup:"+usergroup+" NOT FOUND - user:"+user);
					}
					else {
						//---- join group --------------
						$.ajax({
							async : false,
							type : 'PUT',
							dataType : "text",
							url : serverBCK_API+"/usersgroups?group=" + groupid + "&user=" + user_id,
							data : "",
							success : function(data) {
								ok = true;
								$("#batch-log").append("<br>- JoinUserGroup - usergroup:"+usergroup+" - user:"+user);
							},
							error : function(data) {
								if (error)
									$("#batch-log").append("<br>- <span class='danger'>ERROR 2</span> in JoinUserGroup - usergroup:"+usergroup+" - user:"+user);
								else
									$("#batch-log").append("<br>- <span>PB 2</span> in JoinUserGroup - usergroup:"+usergroup+" - user:"+user);
							}
						});
					}
				},
				error : function(data) {
					if (error)
						$("#batch-log").append("<br>- <span class='danger'>ERROR 3</span> in JoinUserGroup - usergroup:"+usergroup+" - user:"+user);
					else
						$("#batch-log").append("<br>- <span>PB 3</span> in JoinUserGroup - usergroup:"+usergroup+" - user:"+user);
				}
			});
		},
		error : function(data) {
			if (error)
				$("#batch-log").append("<br>- <span class='danger'>ERROR 4</span> in JoinUserGroup - usergroup:"+usergroup+" - user:"+user+" NOT FOUND");
			else
				$("#batch-log").append("<br>- <span>PB 4</span> in JoinUserGroup - usergroup:"+usergroup+" - user:"+user+" NOT FOUND");
		}
	});
	if (!ok && error) g_batch_error.push('join-usergroup');
	return ok;
}

//=================================================
g_actions['leave-usergroup'] = function LeaveUserGroup(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var user = getTxtvals($("user",node));
	var usergroup = getTxtvals($("usergroup",node));
	usergroup = decodeURI(usergroup);
	if (usergroup.startsWith("@"))
		usergroup = usergroup.substring(1);
	if (user.startsWith("@"))
		user = user.substring(1);
	//---- get userid ----------
	var url = serverBCK_API+"/users/user/username/"+user;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		success : function(data) {
			var user_id = data;
			//---- get usergroupid ----------
			var groupid = "";
			var url = serverBCK_API+"/usersgroups";
			$.ajax({
				async : false,
				type : "GET",
				contentType: "text/html",
				dataType : "text",
				url : url,
				success : function(data) {
					var groups = $("group",data);
					for (var k=0;k<groups.length;k++){
						if ($('label',groups[k]).text()==usergroup || $(groups[k]).attr("id")==usergroup)
							groupid = $(groups[k]).attr("id");
					}
					if (groupid=="")
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in LeaveUserGroup - usergroup:"+usergroup+" NOT FOUND - user:"+user);
					else {
						//---- leave group --------------
						$.ajax({
							async : false,
							type : 'DELETE',
							dataType : "text",
							url : serverBCK_API+"/usersgroups?group=" + groupid + "&user=" + user_id,
							data : "",
							success : function(data) {
								ok = true;
								$("#batch-log").append("<br>- LeaveUserGroup - usergroup:"+usergroup+" - user:"+user);
							},
							error : function(data) {
								if (error)
									$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in LeaveUserGroup - usergroup:"+usergroup+" - user:"+user);
								else
									$("#batch-log").append("<br>- ***LeaveUserGroup not done - usergroup:"+usergroup+" - user:"+user);
							}
						});
					}
				},
				error : function(data) {
					if (error)
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in LeaveUserGroup - usergroup:"+usergroup+" - user:"+user);
					else
									$("#batch-log").append("<br>- ***LeaveUserGroup not done - usergroup:"+usergroup+" - user:"+user);
				}
			});
		},
		error : function(data) {
			if (error)
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in LeaveUserGroup - usergroup:"+usergroup+" - user:"+user+" NOT FOUND");
			else
				$("#batch-log").append("<br>- ***in LeaveUserGroup - usergroup:"+usergroup+" - user:"+user+" NOT FOUND");
		}
	});
	if (!ok && error) g_batch_error.push("leave-usergroup");
	return ok;
}

//=================================================
g_actions['delete-usergroup'] = function (node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var usergroup = getTxtvals($("usergroup",node));
	usergroup = decodeURI(usergroup);
	if (usergroup.startsWith("@"))
		usergroup = usergroup.substring(1);
			//---- get usergroupid ----------
			var groupid = "";
			var url = serverBCK_API+"/usersgroups";
			$.ajax({
				async : false,
				type : "GET",
				contentType: "text/html",
				dataType : "text",
				url : url,
				success : function(data) {
					var groups = $("group",data);
					for (var k=0;k<groups.length;k++){
						if ($('label',groups[k]).text().indexOf(usergroup)>-1 || $(groups[k]).attr("id")==usergroup) {
							groupid = $(groups[k]).attr("id");
							//---- delete group --------------
							$.ajax({
								async : false,
								type : 'DELETE',
								dataType : "text",
								url : serverBCK_API+"/usersgroups?group=" + groupid,
								data : "",
								success : function(data) {
									ok = true;
									$("#batch-log").append("<br>- DeleteUserGroup - usergroup:"+usergroup);
								},
								error : function(data) {
									if (error)
										$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in DeleteUserGroup - usergroup:"+usergroup);
									else
										$("#batch-log").append("<br>- ***DeleteUserGroup not done- usergroup:"+usergroup);
								}
							});
						}
					}
				},
				error : function(data) {
					if (error)
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in DeleteUserGroup - usergroup:"+usergroup);
					else
						$("#batch-log").append("<br>- ***DeleteUserGroup - usergroup:"+usergroup + " NOT FOUND");
				}
			});
	if (!ok) g_batch_error.push("delete-usergroup");
	return ok;
}

//===============================================
//===============================================
//======= FOR EACH GROUP USER ===================
//===============================================
//===============================================


//==================================
g_actions['for-each-group-person'] = function (node)
//==================================
{
	var usergroup = getTxtvals($("usergroup",node));
	if (usergroup!="") {
		//---- get usergroupid ----------
		var groupid = "";
		var url = serverBCK_API+"/usersgroups";
		$.ajax({
			async : false,
			type : "GET",
			contentType: "text/html",
			dataType : "text",
			url : url,
			success : function(data) {
				var groups = $("group",data);
				for (var k=0;k<groups.length;k++){
					if ($('label',groups[k]).text()==usergroup) {
						groupid = $(groups[k]).attr("id");
						break;
					}
				}
				if (groupid=="")
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in for-each-group-person - usergroup:"+usergroup+" NOT FOUND");
				else {
					$.ajax({
						async: false,
						type : "GET",
						dataType : "xml",
						url : serverBCK_API+"/usersgroups?group="+groupid,
						success : function(data) {
							let items = $("user",data);
							for ( let i = 0; i < items.length; i++) {
								uuid = $(items[i]).attr('id');
								if (Users_byid[uuid]==undefined){
									$.ajax({
										async: false,
										type : "GET",
										dataType : "xml",
										url : serverBCK_API+"/users/user/"+uuid,
										userid : uuid,
										success : function(data) {
											UIFactory.User.parse_add(data);
										}
									});
								}
								if (Users_byid[uuid]!=undefined){
									const username = Users_byid[uuid].username;
									g_variables['currentuser'] = username;
									$("#batch-log").append("<br>------------- current-user -----------------");
									$("#batch-log").append("<br>- user selected - username:"+username);
									processListActions($(">actions",node).children());
								}
							}
						}
					});
				}
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in FOR-EACH-GROUP-PERSON - usergroup:"+usergroup + " NOT FOUND");
			}
		});
	}
}

//===============================================
//===============================================
//======= FOR EACH GROUP PORTFOLIO ==============
//===============================================
//===============================================


//==================================
g_actions['for-each-group-portfolio'] = function (node)
//==================================
{
	let group = getTxtvals($("group",node));
	let treeref = $(node).attr("id");
	if (group!="")
			//---- get groupid ----------
			var groupid = "";
			var url = serverBCK_API+"/portfoliogroups";
			$.ajax({
				async : false,
				type : "GET",
				contentType: "text/html",
				dataType : "text",
				url : url,
				success : function(data) {
					var groups = $("group",data);
					for (var k=0;k<groups.length;k++){
						if ($('label',groups[k]).text()==group) {
							groupid = $(groups[k]).attr("id");
							break;
						}
					}
					if (groupid=="")
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in for-each-group-portfolio - group:"+group+" NOT FOUND");
					else {
						$.ajax({
							async: false,
							type : "GET",
							dataType : "xml",
							url : serverBCK_API+"/portfoliogroups?group="+groupid,
							success : function(data) {
								var items = $("portfolio",data);
								for ( let i = 0; i < items.length; i++) {
									uuid = $(items[i]).attr('id');
									if (portfolios_byid[uuid]==undefined){
										$.ajax({
											async: false,
											type : "GET",
											dataType : "xml",
											url : serverBCK_API+"/portfolios/portfolio/"+uuid,
											success : function(data) {
												UIFactory.Portfolio.parse_add(data);
											}
										});
									}
									const portfolio = {
										id : portfolios_byid[uuid].id,
										code: portfolios_byid[uuid].code_node.text(),
										label: portfolios_byid[uuid].label_node[LANGCODE].text(),
										currentnode: [], // current node stack
										lastimported: [] // imported node stack
									}
									g_trees[treeref] = portfolio;
									$("#batch-log").append("<br>------------- current-portfolio ---------<br>- - code:"+portfolio.code);
									processListActions($(">actions",node).children());
								}
							}
						});
					}
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in for-each-group-portfolio:"+group);
				}
			});
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Delete Tree ----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['delete-tree'] = function deleteTree(node)
//=================================================
{
	var ok = false;
	var treeref = $(node).attr("select");
	try {
		var portfolioid = g_trees[treeref].id;
		if (portfolioid!=undefined) {
			var url = serverBCK_API+"/portfolios/portfolio/" + portfolioid;
			$.ajax({
				async : false,
				type : "DELETE",
				contentType: "application/xml",
				dataType : "xml",
				url : url,
				data : "",
				success : function(data) {
					ok = true;
					$("#batch-log").append("<br>- tree deleted - portfolioid:"+portfolioid);
				},
				error : function(jqxhr,textStatus) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR 1</span> delete tree - portfolioid:"+portfolioid+" ---- NOT FOUND ----");
				}
			});
		} else {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR 2</span> delete tree - portfolioid:"+portfolioid+" ---- NOT FOUND ----");
		}	
	}
	catch(err) {
		$("#batch-log").append("<br>- ***<span class='danger'>ERROR 3</span> delete tree - portfolioid:"+portfolioid+" ---- NOT FOUND ----");
	}
	if (!ok) g_batch_error.push("delete-tree");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Refresh Tree URL2Units -----------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['refresh-tree-url2unit'] = function refreshTreeURL2Unit(node)
//=================================================
{
	var ok = false;
	var treeref = $(node).attr("select");
	try {
		var portfolioid = g_trees[treeref].id;
		if (portfolioid!=undefined) {
			UIFactory.URL2Unit.bringUpToDate(portfolioid);
			ok = true;
			$("#batch-log").append("<br>- tree-url2unit refreshed - portfolioid:"+portfolioid);
		} else {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> tree-url2unit - portfolioid:"+portfolioid+" ---- NOT FOUND ----");
		}	
	}
	catch(err) {
		$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> tree-url2unit refreshed -portfolioid:"+portfolioid+" ---- NOT FOUND ----");
	}
	if (!ok) g_batch_error.push("refresh-tree-url2unit");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Refresh Tree URL2Portfolios -----------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['refresh-tree-url2portfolio'] = function refreshTreeURL2Portfolio(node)
//=================================================
{
	var ok = false;
	var treeref = $(node).attr("select");
	try {
		var portfolioid = g_trees[treeref].id;
		if (portfolioid!=undefined) {
			UIFactory.URL2Portfolio.bringUpToDate(portfolioid);
			ok = true;
			$("#batch-log").append("<br>- tree-url2portfolio refreshed - portfolioid:"+portfolioid);
		} else {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> tree-url2portfolio - portfolioid:"+portfolioid+" ---- NOT FOUND ----");
		}	
	}
	catch(err) {
		$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> tree-url2portfolio refreshed -portfolioid:"+portfolioid+" ---- NOT FOUND ----");
	}
	if (!ok) g_batch_error.push("refresh-tree-url2portfolio");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//-------------------------- Create Tree --------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['create-tree'] = function createTree(node)
//=================================================
{
	var ok = false;
	var code = getvarvals($("code",node));
	if (code=="")
		code = getTxtvals($("code",node));
	code =  cleanCode(code,true);
	var treeref = $(node).attr('id');
	if (code!="") {
		var url = serverBCK_API+"/portfolios/portfolio/code/" + code;
		$.ajax({
			async : false,
			type : "GET",
			dataType : "xml",
			url : url,
			code : code,
			success : function(data) {
				ok = true;
				$("#batch-log").append("<br>- tree already created - code:"+code);
				var result = $("portfolio", data);
				const portfolio = {
					id : $(result).attr('id'),
					code: code,
					label: "",
					currentnode: [], // current node stack
					lastimported: [], // imported node stack
				}
				g_trees[treeref] = portfolio;
			},
			error : function(data) {
				let label_fr = getvarvals($("label-fr",node));
				if (label_fr=="")
					label_fr = getTxtvals($("label-fr",node));
				let label_en = getvarvals($("label-en",node));
				if (label_en=="")
					label_en = getTxtvals($("label-en",node));
				if (label_fr=="")
					label_fr = label_en;
				if (label_en=="")
					label_en = label_fr;
				var template = getTxtvals($("template",node));
				//----- create tree from template -----
				var portfolioid = "";
				var url = serverBCK_API+"/portfolios/instanciate/null?sourcecode="+template+"&targetcode="+code+"&owner=true";
				$.ajax({
					async : false,
					type : "POST",
					contentType: "application/xml",
					dataType : "text",
					url : url,
					data : "",
					success : function(data) {
						ok = true;
						portfolioid = data;
						const portfolio = {
							id : portfolioid,
							code: code,
							label: "",
							currentnode: [], // current node stack
							lastimported: [], // imported node stack
						}
						g_trees[treeref] = portfolio;
						//----- update tree label -----
						if (code!="" && (label_fr!="" || label_en!="")) {
							$.ajax({
								async : false,
								type : "GET",
								dataType : "xml",
								url : serverBCK_API+"/nodes?portfoliocode=" + code + "&semtag=root",
								success : function(data) {
									var nodeid = $("asmRoot",data).attr('id');
									var xml = "<asmResource xsi_type='nodeRes'>";
									xml += "<code>"+code+"</code>";
									xml += "<label lang='en'>"+label_en+"</label><label lang='fr'>"+label_fr+"</label>";

//									for (var lan=0; lan<languages.length;lan++)
//										xml += "<label lang='"+languages[lan]+"'>"+label+"</label>";
									xml += "</asmResource>";
									$.ajax({
										async : false,
										type : "PUT",
										contentType: "application/xml",
										dataType : "text",
										data : xml,
										url : serverBCK_API+"/nodes/node/" + nodeid + "/noderesource",
										success : function(data) {
											ok = true;
											$("#batch-log").append("<br>- tree created ("+portfolioid+") - code:"+code);
										},
										error : function(data) {
											$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in  create tree - code:"+code);
										}
									});
								},
								error : function(data) {
									$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in  create tree - code:"+code);
								}
							});
						} else {
							$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in  create tree update root label - code:"+code);
						}
					},
					error : function(data) {
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in  create tree - code:"+code);
					}
				});
			}
		});
	} else {
		$("#batch-log").append("<br>-***<span class='danger'>ERROR</span> in  create tree - code is empty");
	}
	if (!ok) g_batch_error.push("create-tree");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//---------------------------FOLDERS  -----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['select-folder'] = function (node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var code = getvarvals($("code",node));
	if (code=="")
		code = getTxtvals($("code",node));
	code =  cleanCode(code);
	//----- get tree id -----
	var portfolioid = UIFactory["Portfolio"].getid_bycode(code,false); 
	//------------------------
	if (portfolioid!=""){
		ok = true;
		const portfolio = {
			id : portfolioid,
			code: code,
			label: "",
			currentnode: [], // current node stack
			lastimported: [], // imported node stack
		}
		var treeref = $(node).attr('id');
		g_trees[treeref] = portfolio;
		$("#batch-log").append("<br>- folder selected -  - code:"+code+" - portfolioid:"+portfolioid);
	}
	else {
		if (error)
			$("#batch-log").append("<br> ***<span class='danger'>ERROR</span> - folder does not exist  - code:"+code);
		else
			$("#batch-log").append("<br> **** folder does not exist  - code:"+code);
	}
	if (!ok && error) g_batch_error.push("select-folder");
	return ok;
}

//=================================================
g_actions['delete-folder'] = function (node)
//=================================================
{
	var ok = false;
	var treeref = $(node).attr("select");
	try {
		var portfolioid = g_trees[treeref].id;
		if (portfolioid!=undefined) {
			var url = serverBCK_API+"/portfolios/portfolio/" + portfolioid;
			$.ajax({
				async : false,
				type : "DELETE",
				contentType: "application/xml",
				dataType : "xml",
				url : url,
				data : "",
				success : function(data) {
					ok = true;
					$("#batch-log").append("<br>- folder deleted - portfolioid:"+portfolioid);
				},
				error : function(jqxhr,textStatus) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR 1</span> delete folder - portfolioid:"+portfolioid+" ---- NOT FOUND ----");
				}
			});
		} else {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR 2</span> delete folder - portfolioid:"+portfolioid+" ---- NOT FOUND ----");
		}	
	}
	catch(err) {
		$("#batch-log").append("<br>- ***<span class='danger'>ERROR 3</span> delete folder - portfolioid:"+portfolioid+" ---- NOT FOUND ----");
	}
	if (!ok) g_batch_error.push("delete-folder");
	return ok;
}

//=================================================
g_actions['archive-folder'] = function (node)
//=================================================
{
	var ok = false;
	var treeref = $(node).attr("select");
	var uuids = "";
	var nbeltsperarchive = 10;
	try {
		var projectcode = g_trees[treeref].code;
		if (projectcode!=undefined) {
			$.ajax({
				type : "GET",
				dataType : "xml",
				url : serverBCK_API+"/portfolios?active=1&search="+projectcode,
				success : function(data) {
					UIFactory["Portfolio"].parse(data);
					for (var i=0;i<portfolios_list.length;i=i+parseInt(nbeltsperarchive)){
						uuids = "";
						for (var j=0;j<nbeltsperarchive && i+j<portfolios_list.length;j++){
							if (j>0)
								uuids += ",";
							uuids += portfolios_list[i+j].id;
						}
						$.ajax({
							async : false,
							type : "GET",
							dataType : "text",
							url : serverBCK_API+"/portfolios/zip?portfolios="+uuids+"&archive=y",
							success : function(data) {
								$("#batch-log").append("<br>- folder archive - portfolioids:"+uuids);
							},
							error : function(jqxhr,textStatus) {
								$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> archive folder - portfolioid:"+uuids);
							}
						});
					}
				},
				error : function(jqxhr,textStatus) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR 2</span> archive folder - portfolioid:"+uuids+" ---- NOT FOUND ----");
				}
			});
		} else {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR 2</span> archive folder - portfolioid:"+uuids+" ---- NOT FOUND ----");
		}	
	}
	catch(err) {
		$("#batch-log").append("<br>- ***<span class='danger'>ERROR 3</span> archive folder - portfolioid:"+uuids+" ---- NOT FOUND ----");
	}
	if (!ok) g_batch_error.push("archive-folder");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//---------------------------Select Tree --------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['select-tree'] = function selectTree(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var code = getvarvals($("code",node));
	if (code=="")
		code = getTxtvals($("code",node));
	code =  cleanCode(code,true);
	//----- get tree id -----
	var portfolioid = "";
	if (code=='self' || code=='#self') { 
		portfolioid = g_portfolioid;
		code = $("code",$("asmRoot>asmResource[xsi_type='nodeRes']",g_portfolio_current)).text();
	} else
		portfolioid = UIFactory["Portfolio"].getid_bycode(code,false); 
	//------------------------
	if (portfolioid!=""){
		ok = true;
		const portfolio = {
			id : portfolioid,
			code: code,
			label: "",
			currentnode: [], // current node stack
			lastimported: [], // imported node stack
		}
		var treeref = $(node).attr('id');
		g_trees[treeref] = portfolio;
		$("#batch-log").append("<br>- tree selected -  - code:"+code+" - portfolioid:"+portfolioid);
	}
	else {
		if (error)
			$("#batch-log").append("<br> ***<span class='danger'>ERROR</span> tree does not exist  - code:"+code);
		else
			$("#batch-log").append("<br> ***tree does not exist  - code:"+code);
	}
	if (!ok && error) g_batch_error.push("select-tree");
	return ok;
}


//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Copy Tree -----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['copy-tree'] = function copyTree(node)
//=================================================
{
	var ok = false;
	var code = getTxtvals($("code",node));
	var label = getTxtvals($("label",node));
	var template = getTxtvals($("template",node));
	$("#batch-log").append("<br>copy-tree template:|"+template+"| code:|"+code+"| label:|"+label+"|");
	//----- create tree from template -----
	var portfolioid = "";
	portfolioid = UIFactory["Portfolio"].copy_bycode(template,code);
	//----- update tree label -----
	if (code!="" && label!="")
		$.ajax({
			async : false,
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/nodes?portfoliocode=" + code + "&semtag=root",
			success : function(data) {
				var nodeid = $("asmRoot",data).attr('id');
				var xml = "<asmResource xsi_type='nodeRes'>";
				xml += "<code>"+code+"</code>";
				xml += "<label lang='"+LANG+"'>"+label+"</label>";
				xml += "</asmResource>";
				$.ajax({
					async : false,
					type : "PUT",
					contentType: "application/xml",
					dataType : "text",
					data : xml,
					url : serverBCK_API+"/nodes/node/" + nodeid + "/noderesource",
					success : function(data) {
						ok = true;
						treeid = data;
						$("#batch-log").append("<br>- copy-tree created ("+treeid+") - code:"+code);
					},
					error : function(data) {
						$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in  copy-tree - code:"+code);
					}
				});
			},
			error : function(data) {
				$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in  copy-tree - code:"+code);
			}
		});
	if (!ok) g_batch_error.push("copy-tree");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Update Tree Root -----------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['update-tree-root'] = function updateTreeRoot(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var treeref = $(node).attr("select");
	var newcode = getTxtvals($("newcode",node));
	var label = getTxtvals($("label",node));
	if (newcode!="") {
		$.ajax({
			async : false,
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/nodes?portfoliocode=" + g_trees[treeref].code + "&semtag=root",
			success : function(data) {
				let nodeid = $("asmRoot",data).attr('id');
				let oldcode = $("code",$("asmRoot>asmResource[xsi_type='nodeRes']",data)).text();
				if (oldcode.indexOf(".")>=0) {
					//--------------  if not folder -------------
					var xml = "<asmResource xsi_type='nodeRes'>";
					xml += "<code>"+newcode+"</code>";
					for (var lan=0; lan<languages.length;lan++)
						if (lan==LANGCODE && label!="")
							xml += "<label lang='"+languages[lan]+"'>"+label+"</label>";
						else
							xml += "<label lang='"+languages[lan]+"'>"+$("label[lang='"+languages[lan]+"']",$("asmResource[xsi_type='nodeRes']",data)).text()+"</label>";
					xml += "</asmResource>";
					$.ajax({
						async : false,
						type : "PUT",
						contentType: "application/xml",
						dataType : "text",
						data : xml,
						url : serverBCK_API+"/nodes/node/" + nodeid + "/noderesource",
						success : function(data) {
							ok = true;
							$("#batch-log").append("<br>- tree root updated ("+g_trees[treeref].code+") - newcode:"+newcode);
								//------------------
						},
						error : function(data) {
							if (error)
								$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in  updateTreeRoot - code:"+g_trees[treeref].code+" not found");
							else
								$("#batch-log").append("<br>- ***PB in  updateTreeRoot - code:"+g_trees[treeref].code+" not found");
						}
					});
				} else {
					//--------------  if folder -------------
					$.ajax({
						async: false,
						folder : this,
						type : "GET",
						dataType : "xml",
						url : serverBCK_API+"/portfolios?active=1&project="+oldcode,
						success : function(data) {
							ok =true;
							var items = $("portfolio",data);
							for ( var i = 0; i < items.length; i++) {
								var portfolio_rootid = $("asmRoot",items[i]).attr("id");
								var portfolio_code = $("code",$("asmRoot>asmResource[xsi_type='nodeRes']",items[i])).text();
								var newportfolio_code = portfolio_code.replace(oldcode,newcode);
								var xml = "";
								xml +="<asmResource xsi_type='nodeRes'>";
								xml +="<code>"+newportfolio_code+"</code>";
								for (var j=0; j<languages.length;j++){
								if (newportfolio_code==newcode && j==LANGCODE && label!="")
									xml += "<label lang='"+languages[j]+"'>"+label+"</label>";
								else
									xml +=" <label lang='"+languages[j]+"'>"+ $("label[lang='"+languages[j]+"']",$("asmRoot>asmResource[xsi_type='nodeRes']",items[i])[0]).text()+"</label>";	
								}
								xml +="</asmResource>";
								strippeddata = xml.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
								UICom.query("PUT",serverBCK_API+'/nodes/node/'+portfolio_rootid+'/noderesource',null,"text",strippeddata);
								$("#batch-log").append("<br>- tree root updated - newcode:"+newportfolio_code);
							}
						},
						error : function(jqxhr,textStatus) {
							if (error)
								$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in  updateTreeRoot - code:"+g_trees[treeref].code +" - Server Error rename: "+textStatus);
							else
								$("#batch-log").append("<br>- ***PB in  updateTreeRoot - code:"+g_trees[treeref].code +" - Server Error rename: "+textStatus);
						}
					});
				}
			},
			error : function(data) {
				if (error)
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in  updateTreeRoot - code:"+g_trees[treeref].code);
				else
					$("#batch-log").append("<br>- ***PB in  updateTreeRoot - code:"+g_trees[treeref].code);
			}
		});
	} else {
		$("#batch-log").append("<br>-***<span class='danger'>ERROR</span> in updateTreeRoot - newcode is empty");
	}
	if (!ok && error) g_batch_error.push("update-tree-root");
	return ok;
}


//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Share Tree ----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['share-tree'] = function shareTree(node)
//=================================================
{
	var ok = false;
	var role = "";
	var user = "";
	var treeref = $(node).attr("select");
	var role = getTxtvals($("role",node));
	var user = getTxtvals($("user",node));
	if (user.startsWith("@"))
		user = user.substring(1);
	//---- get userid ----------
	if (g_userids[user]==undefined)
		$.ajax({
			async : false,
			type : "GET",
			contentType: "application/xml",
			dataType : "text",
			url : serverBCK_API+"/users/user/username/"+user,
			success : function(data) {
				g_userids[user] = data;
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in share tree ("+g_trees[treeref].code+") - role:"+role);
			}
		});
	const user_id = g_userids[user];
	//---- get role groupid ----------
	var groupid = "";
	$.ajax({
		async : false,
		type : "GET",
		contentType: "text/html",
		dataType : "text",
		user : user,
		user_id : user_id,
		url : serverBCK_API+"/rolerightsgroups?portfolio="+g_trees[treeref].id+"&role="+role,
		success : function(data) {
			groupid = data;
			//---- share tree --------------
			const xml = "<users><user id='"+this.user_id+"'/></users>";
			$.ajax({
				async : false,
				type : "POST",
				contentType: "application/xml",
				user : this.user,
				user_id : this.user_id,
				dataType : "xml",
				url : serverBCK_API+"/rolerightsgroups/rolerightsgroup/" + groupid + "/users",
				data : xml,
				success : function(data) {
					ok = true;
					$("#batch-log").append("<br>- tree shared ("+g_trees[treeref].code+") - user:"+this.user+"("+this.user_id+") - role:"+role);
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in share tree ("+g_trees[treeref].code+") - user:"+this.user+" ("+this.user_id+") - role:"+role);
				}
			});
		}
	});
	if (!ok) g_batch_error.push("share-tree");
	return ok;
}

//=================================================
g_actions['share-tree-byemail'] = function (node)
//=================================================
{
	var ok = false;
	var role = "";
	var user = "";
	var treeref = $(node).attr("select");
	var role = getTxtvals($("role",node));
	var email = getTxtvals($("user",node));
	//---- get userid ----------
	var url = serverBCK_API+"/users/user/username/"+user;
	var xml = "<users><user email='"+email+"'/></users>";
	//---- get role groupid ----------
	var groupid = "";
	var url = serverBCK_API+"/rolerightsgroups?portfolio="+g_trees[treeref].id+"&role="+role;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "text/html",
		dataType : "text",
		url : url,
		success : function(data) {
			groupid = data;
			//---- share tree --------------
			var url = serverBCK_API+"/rolerightsgroups/rolerightsgroup/" + groupid + "/users";
			$.ajax({
				async : false,
				type : "POST",
				contentType: "application/xml",
				dataType : "xml",
				url : url,
				data : xml,
				success : function(data) {
					ok = true;
					$("#batch-log").append("<br>- tree shared ("+g_trees[treeref].code+") - user:"+user_id+" - role:"+role);
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in share tree ("+g_trees[treeref].code+") - role:"+role);
				}
			});
		}
	});
	if (!ok) g_batch_error.push("share-tree-byemail");
	return ok;
}

//================================================
g_actions['share-trees'] = function (node) // pour
//================================================
{
	var ok = false;
	const select = $(node).attr("select");
	const role = getTxtvals($("role",node));
	const user = (getTxtvals($("user",node)).startsWith("@")) ? getTxtvals($("user",node)).substring(1) : getTxtvals($("user",node));
	//---- get userid ----------
	if (g_userids[user]==undefined)
		$.ajax({
			async : false,
			type : "GET",
			contentType: "application/xml",
			dataType : "text",
			url : serverBCK_API+"/users/user/username/"+user,
			success : function(data) {
				g_userids[user] = data;
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in share trees ("+g_trees[treeref].code+") - role:"+role);
			}
		});
	const user_id = g_userids[user];
	const folder = select.startsWith("folder:");
	const treecode = (folder) ? select.substring(7) : select;
	const url = serverBCK_API+"/portfolios?active=1&search="+treecode;
	$.ajax({
		async:false,
		type : "GET",
		dataType : "xml",
		url : url,
		success : function(data) {
			const portfolios = $("portfolio",data);
			for ( let i = 0; i < portfolios.length; i++) {
				const portfolioid = $(portfolios[i]).attr("id");
				const code = $("code",$("asmRoot>asmResource[xsi_type='nodeRes']",portfolios[i])).text();
				if (!folder || (folder && code.indexOf(".")<0)) {
					//---- get role groupid ----------
					let groupid = "";
					$.ajax({
						async : false,
						type : "GET",
						contentType: "text/html",
						dataType : "text",
						url : serverBCK_API+"/rolerightsgroups?portfolio="+portfolioid+"&role="+role,
						success : function(data) {
							groupid = data;
							//---- share tree --------------
							const xml = "<users><user id='"+user_id+"'/></users>";
							$.ajax({
								async : false,
								type : "POST",
								contentType: "application/xml",
								dataType : "xml",
								url : serverBCK_API+"/rolerightsgroups/rolerightsgroup/" + groupid + "/users",
								data : xml,
								success : function(data) {
									ok = true;
									$("#batch-log").append("<br>- tree shared ("+code+") - user:"+user_id+" - role:"+role);
								},
								error : function(data) {
									$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in share trees ("+code+") - role:"+role);
								}
							});
						}
					});
				}
			}
		}
	});
	if (!ok) g_batch_error.push("share-trees");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Set Owner Tree ----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['set-owner'] = function setOwner(node)
//=================================================
{
	var ok = false;
	var user = "";
	var treeref = $(node).attr("select");
	var user = getTxtvals($("user",node));
	if (user.startsWith("@"))
		user = user.substring(1);
	//---- get userid ----------
	var url = serverBCK_API+"/users/user/username/"+user;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		success : function(data) {
			var userid = data;
			//---- set owner --------------
			var url = serverBCK_API+"/portfolios/portfolio/" + g_trees[treeref].id + "/setOwner/" + userid;
			$.ajax({
				async : false,
				type : "PUT",
				dataType : "text",
				url : url,
				success : function(data) {
					ok = true;
					$("#batch-log").append("<br>- tree owner changed ("+g_trees[treeref].code+") - user:"+user);
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> tree owner changed ("+g_trees[treeref].code+") - user:"+user);
				}
			});
		},
		error : function(data) {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> tree owner changed ("+g_trees[treeref].code+") - user:"+user);
		}
	});
	if (!ok) g_batch_error.push("set-owner");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Re-Instantiate ------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['re-instantiate-tree'] = function reInstantiateTree(node)
//=================================================
{
	var ok = false;
	var treeref = $(node).attr("select");
	var url = serverBCK_API+"/portfolios/portfolio/" + g_trees[treeref].id + "/parserights";
	$.ajax({
		async : false,
		type : "POST",
		dataType : "text",
		url : url,
		success : function(data) {
			ok = true;
			$("#batch-log").append("<br>- tree re-instantiated ("+g_trees[treeref].code+")");
		},
		error : function(data) {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in tree re-instantiated ("+g_trees[treeref].code+")");
		}
	});
	if (!ok) g_batch_error.push("re-instantiate-tree");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Unshare Tree ----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['unshare-tree'] = function unshareTree(node)
//=================================================
{
	var ok = false;
	var treeref = $(node).attr("select");
	var role = getTxtvals($("role",node));
	var user = getTxtvals($("user",node));
	if (user.startsWith("@"))
		user = user.substring(1);
	//---- get userid ----------
	if (g_userids[user]==undefined)
		$.ajax({
			async : false,
			type : "GET",
			contentType: "application/xml",
			dataType : "text",
			url : serverBCK_API+"/users/user/username/"+user,
			success : function(data) {
				g_userids[user] = data;
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in share tree ("+g_trees[treeref].code+") - role:"+role);
			}
		});
	const user_id = g_userids[user];
	//---- get role groupid ----------
	var groupid = "";
	var url = serverBCK_API+"/rolerightsgroups?portfolio="+g_trees[treeref].id+"&role="+role;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "text/html",
		dataType : "text",
		url : url,
		success : function(data) {
			groupid = data;
			//---- unshare tree --------------
			var url = serverBCK_API+"/rolerightsgroups/rolerightsgroup/" + groupid + "/users/user/"+user_id;
			$.ajax({
				async : false,
				type : "DELETE",
				contentType: "application/xml",
				dataType : "xml",
				url : url,
				data : "",
				success : function(data) {
					ok = true;
					$("#batch-log").append("<br>- tree unshared ("+g_trees[treeref].code+") - user:"+user_id+" - role:"+role);
				},
				error : function(data) {
					$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in unshare tree ("+g_trees[treeref].code+") - role:"+role);
				}
			});
		}
	});
	if (!ok) g_batch_error.push("unshare-tree");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//--------------------------- -byid -------------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['update-field-byid'] = function updateFieldById(node)
//=================================================
{
	var ok = false;
	var text = getTxtvals($("text",node));
	var nodeid = getTxtvals($("uuid",node));
	var xml = "<asmResource xsi_type='Field'>";
	xml += "<text lang='"+LANG+"'>"+text+"</text>";
	xml += "</asmResource>";
	$.ajax({
		async : false,
		type : "PUT",
		contentType: "application/xml",
		dataType : "text",
		data : xml,
		url : serverBCK_API+"/resources/resource/" + nodeid,
		success : function(data) {
			ok = true;
			$("#batch-log").append("<br>- resource updated ("+nodeid+")");
		},
		error : function(data) {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update resource("+nodeid+")");
		}
	});
	if (!ok) g_batch_error.push("update-field-byid");
	return ok;
}

//=================================================
g_actions['reset-document-byid'] = function resetDocumentById(node)
//=================================================
{
	var ok = false;
	var nodeid = getTxtvals($("uuid",node));
	var xml = "<asmResource xsi_type='Document'>";
	xml += "<filename lang='fr'>Aucun document</text>";
	xml += "<filename lang='en'>No Document</text>";
	xml += "<size lang='fr'></text>";
	xml += "<size lang='en'></text>";
	xml += "<type lang='fr'></text>";
	xml += "<type lang='en'></text>";
	xml += "<fileid lang='fr'></text>";
	xml += "<fileid lang='en'></text>";
	xml += "</asmResource>";
	$.ajax({
		async : false,
		type : "PUT",
		contentType: "application/xml",
		dataType : "text",
		data : xml,
		url : serverBCK_API+"/resources/resource/" + nodeid +"?delfile=true",
		success : function(data) {
			ok = true;
			$("#batch-log").append("<br>- document reset ("+nodeid+")");
		},
		error : function(data) {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in reset document("+nodeid+")");
		}
	});
	if (!ok) g_batch_error.push("reset-document-byid");
	return ok;
}

//=================================================
g_actions['delete-node-byid'] = function deleteNodeById(node)
//=================================================
{
	var ok = false;
	var nodeid = getTxtvals($("uuid",node));
	$.ajax({
		async : false,
		type : "DELETE",
		dataType : "text",
		url : serverBCK_API+"/nodes/node/" + nodeid,
		data : "",
		success : function(data) {
			ok = true;
			$("#batch-log").append("<br>- node deleted ("+nodeid+")");
		},
		error : function(data) {
			$("#batch-log").append("<br>- *** <span class='danger'>ERROR</span> in deleting node : "+nodeid);
		}
	});
	if (!ok) g_batch_error.push("delete-node-byid");
	return ok;
}

//=================================================
g_actions['delete-tree-byid'] = function (node)
//=================================================
{
	var ok = false;
	var portfolioid = getTxtvals($("uuid",node));
	$.ajax({
		async : false,
		type : "DELETE",
		dataType : "text",
		url : serverBCK_API+"/portfolios/portfolio/" + portfolioid,
		data : "",
		success : function(data) {
			ok = true;
			$("#batch-log").append("<br>- tree deleted ("+portfolioid+")");
		},
		error : function(data) {
			$("#batch-log").append("<br>- *** <span class='danger'>ERROR</span> in deleting tree : "+portfolioid);
		}
	});
	if (!ok) g_batch_error.push("delete-tree-byid");
	return ok;
}


//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//--------------------------- Portfolio Group ---------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['create-portfoliogroup'] = function CreatePortfolioGroup(node)
//=================================================
{
	var ok = false;
	var portfoliogroup = getTxtvals($("portfoliogroup",node));
	var url = serverBCK_API+"/portfoliogroups?type=portfolio&label="+portfoliogroup;
	$.ajax({
		async : false,
		type : "POST",
		contentType: "application/xml; charset=UTF-8",
		dataType : "text",
		url : url,
		success : function(data) {
			ok = true;
			get_list_portfoliosgroups();
			$("#batch-log").append("<br>- portfoliogroup created - label:"+portfoliogroup);
		},
		error : function(data) {
			ok = true;
			$("#batch-log").append("<br>- *** already defined - label:"+portfoliogroup);
		}
	});
	if (!ok) g_batch_error.push("create-portfoliogroup");
	return ok;
}

//=================================================
g_actions['join-portfoliogroup'] = function JoinPortfolioGroup(node)
//=================================================
{
	var ok = false;
	var portfoliogroup = getTxtvals($("portfoliogroup",node));
	portfoliogroup = decodeURI(portfoliogroup);
	if (portfoliogroup.startsWith("@"))
		portfoliogroup = portfoliogroup.substring(1);
	var select = $(node).attr("select");  // select = #portfoliocode. or refid
	//---- get portfoliogroupid ----------
	var groupid = "";
	var url = serverBCK_API+"/portfoliogroups";
	$.ajax({
		async : false,
		type : "GET",
		dataType : "xml",
		url : url,
		success : function(data) {
			var groups = $("group",data);
			for (var k=0;k<groups.length;k++){
				if ($('label',groups[k]).text()==portfoliogroup)
					groupid = $(groups[k]).attr("id");
			}
			if (groupid=="")
				$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in JoinPortfolioGroup - portfoliogroup:"+portfoliogroup+" NOT FOUND");
			else {
				if (select.indexOf("#")<0) {
					var treeref = select.replace(".","");
					//---- join group --------------
					$.ajax({
						async : false,
						type : 'PUT',
						dataType : "text",
						url : serverBCK_API+"/portfoliogroups?group="+groupid+"&uuid=" + g_trees[treeref].id,
						data : "",
						success : function(data) {
							ok = true;
							$("#batch-log").append("<br>- JoinPortfolioGroup - portfoliogroup:"+portfoliogroup+" - portfolio:"+g_trees[treeref].code);
						},
						error : function(data) {
							$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in JoinPortfolioGroup - portfoliogroup:"+portfoliogroup+" - portfolio:"+g_trees[treeref].code);
						}
					});
				}else if (select.length>2) {
					var url = serverBCK_API+"/portfolios?active=1&search="+select.substring(1);
					$.ajax({
						async: false,
						type : "GET",
						dataType : "xml",
						url : url,
						success : function(data) {
							var trees = $("portfolio",data);
							for (var i=0; i<trees.length; i++){
								var portfolioid = $(trees[i]).attr("id");
								//---- join group --------------
								$.ajax({
									async : false,
									type : 'PUT',
									dataType : "text",
									url : serverBCK_API+"/portfoliogroups?group="+groupid+"&uuid=" + portfolioid,
									data : "",
									success : function(data) {
										ok = true;
										$("#batch-log").append("<br>- JoinPortfolioGroup - portfoliogroup:"+portfoliogroup+" - portfolio:"+portfolioid);
									},
									error : function(data) {
										$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in JoinPortfolioGroup - portfoliogroup:"+portfoliogroup+" - portfolio:"+portfolioid);
									}
								});
							}
						}
					});

				}
			}
		},
		error : function(data) {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in JoinPortfolioGroup - portfoliogroup:"+portfoliogroup);
		}
	});
	if (!ok) g_batch_error.push("join-portfoliogroup");
	return ok;
}

//=================================================
g_actions['leave-portfoliogroup'] = function LeavePortfolioGroup(node)
//=================================================
{
	var ok = false;
	var portfoliogroup = getTxtvals($("portfoliogroup",node));
	if (portfoliogroup.startsWith("@"))
		portfoliogroup = portfoliogroup.substring(1);
	var select = $(node).attr("select");
	var treeref = select.replace(".","");
	//---- get portfoliogroupid ----------
	var groupid = "";
	var url = serverBCK_API+"/portfoliogroups";
	$.ajax({
		async : false,
		type : "GET",
		dataType : "xml",
		url : url,
		success : function(data) {
			var groups = $("group",data);
			for (var k=0;k<groups.length;k++){
				if ($('label',groups[k]).text()==portfoliogroup || $(groups[k]).attr("id")==portfoliogroup)
					groupid = $(groups[k]).attr("id");
			}
			if (groupid=="")
				$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in LeavePortfolioGroup - portfoliogroup : "+portfoliogroup+" NOT FOUND");
			else {
				//---- leave group --------------
				$.ajax({
					async : false,
					type : 'DELETE',
					dataType : "text",
					url : serverBCK_API+"/portfoliogroups?group="+groupid+"&uuid=" + g_trees[treeref].id,
					data : "",
					success : function(data) {
						ok = true;
						$("#batch-log").append("<br>- LeavePortfolioGroup - portfoliogroup : "+portfoliogroup+" - portfolio : "+g_trees[treeref].code);
					},
					error : function(data) {
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in JoinPortfolioGroup - portfoliogroup : "+portfoliogroup+" - portfolio:"+g_trees[treeref].code);
					}
				});
			}
		},
		error : function(data) {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in JoinPortfolioGroup - portfoliogroup:"+portfoliogroup+" - portfolio:"+g_trees[treeref].code);
		}
	});
	if (!ok) g_batch_error.push("leave-portfoliogroup");
	return ok;
}

//=================================================
g_actions['share-portfoliogroup'] = function sharePortfolioGroup(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var user = getTxtvals($("identifier",node));;
	if (user.startsWith("@"))
		user = user.substring(1);
	var role = getTxtvals($("role",node));
	var portfoliogroup = getTxtvals($("portfoliogroup",node));
	var portfoliogroupid = get_portfoliogroupid(portfoliogroup);
	var url = serverBCK_API+"/users/user/username/"+user;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		success : function(data) {
			var user_id = data;
			var users = "<users><user id='"+user_id+"'/></users>";
			$.ajax({
				async : false,
				type : "GET",
				dataType : "xml",
				url : serverBCK_API+"/portfoliogroups?group="+portfoliogroupid,
				success : function(data) {
					var portfolios = $("portfolio",data);
					if (portfolios.length>0) {
						for (var i=0; i<portfolios.length;i++) {
							var portfolioid = $(portfolios[i]).attr("id");
							//---- get role groupid ----------
							var groupid = "";
							var url = serverBCK_API+"/rolerightsgroups?portfolio="+portfolioid+"&role="+role;
							$.ajax({
								async : false,
								type : "GET",
								contentType: "text/html",
								dataType : "text",
								url : url,
								success : function(data) {
									groupid = data;
									//---- share tree --------------
									var url = serverBCK_API+"/rolerightsgroups/rolerightsgroup/" + groupid + "/users";
									$.ajax({
										async : false,
										type : "POST",
										contentType: "application/xml",
										dataType : "xml",
										url : url,
										data : users,
										success : function(data) {
											ok = true;
											$("#batch-log").append("<br>* tree shared - portfoliogroup : "+portfoliogroup+" - user : "+user+" - role : "+role+" - portfolioid:"+portfolioid);
										},
										error : function(data) {
											$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in sharing tree - portfoliogroup : "+portfoliogroup+" - user : "+user+" - role : "+role+" - portfolioid : "+portfolioid);
										}
									});
								},
								error : function(data) {
									$("#batch-log").append("<br>*** <span class='danger'>ERROR</span> role:"+role+" NOT FOUND - portfolioid : "+portfolioid);
								}
							});
						}
					} else {
						if (error)
							$("#batch-log").append("<br>- <span class='danger'>ERROR</span> - portfoliogroup : "+portfoliogroup+" is EMPTY");
						else
							$("#batch-log").append("<br>*** share-portfoliogroup : "+portfoliogroup+" is EMPTY");
					}
				},		
				error : function(data) {
					$("#batch-log").append("<br>- <span class='danger'>ERROR</span> Portfoliogroup does not exist - portfoliogroup:"+portfoliogroup);
				}
			});
		},
		error : function(data) {
			$("#batch-log").append("<br>- <span class='danger'>ERROR</span> user : "+user+" NOT FOUND");
		}
	});
	if (!ok && error) g_batch_error.push("share-portfoliogroup");
	return ok;
}

//=================================================
g_actions['unshare-portfoliogroup'] = function unsharePortfolioGroup(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var user = getTxtvals($("identifier",node));;
	if (user.startsWith("@"))
		user = user.substring(1);
	var role = getTxtvals($("role",node));
	var portfoliogroup = getTxtvals($("portfoliogroup",node));
	var portfoliogroupid = get_portfoliogroupid(portfoliogroup);
	var url = serverBCK_API+"/users/user/username/"+user;
	$.ajax({
		async : false,
		type : "GET",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		success : function(data) {
			var user_id = data;
			$.ajax({
				async : false,
				type : "GET",
				dataType : "xml",
				url : serverBCK_API+"/portfoliogroups?group="+portfoliogroupid,
				success : function(data) {
					var portfolios = $("portfolio",data);
					if (portfolios.length>0) {
						for (var i=0; i<portfolios.length;i++) {
							var portfolioid = $(portfolios[i]).attr("id");
							//---- get role groupid ----------
							var groupid = "";
							var url = serverBCK_API+"/rolerightsgroups?portfolio="+portfolioid+"&role="+role;
							$.ajax({
								async : false,
								type : "GET",
								contentType: "text/html",
								dataType : "text",
								url : url,
								success : function(data) {
									groupid = data;
									//---- unshare tree --------------
									var url = serverBCK_API+"/rolerightsgroups/rolerightsgroup/" + groupid + "/users/user/"+user_id;
									$.ajax({
										async : false,
										type : "DELETE",
										contentType: "application/xml",
										dataType : "xml",
										url : url,
										success : function(data) {
											ok = true;
											$("#batch-log").append("<br>* tree unshared - portfoliogroup : "+portfoliogroup+" - user : "+user+" - role : "+role+" - portfolioid:"+portfolioid);
										},
										error : function(data) {
											$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in unsharing tree - portfoliogroup : "+portfoliogroup+" - user : "+user+" - role : "+role+" - portfolioid : "+portfolioid);
										}
									});
								},
								error : function(data) {
									$("#batch-log").append("<br>- <span class='danger'>ERROR</span> role:"+role+" NOT FOUND - portfolioid : "+portfolioid);
								}
							});
						}
					} else {
						if (error)
							$("#batch-log").append("<br>*** <span class='danger'>ERROR</span> - portfoliogroup : "+portfoliogroup+" is EMPTY");
						else
							$("#batch-log").append("<br>*** share - portfoliogroup : "+portfoliogroup+" is EMPTY");
					}
				},		
				error : function(data) {
					$("#batch-log").append("<br>- <span class='danger'>ERROR</span> Portfoliogroup does not exist - portfoliogroup:"+portfoliogroup);
				}
			});
		},
		error : function(data) {
			$("#batch-log").append("<br>- <span class='danger'>ERROR</span> user : "+user+" NOT FOUND");
		}
	});
	if (!ok && error) g_batch_error.push("unshare-portfoliogroup");
	return ok;
}

//=================================================
g_actions['delete-portfoliogroup'] = function (node)
//=================================================
{
	var ok = false;
	var portfoliogroup = getTxtvals($("portfoliogroup",node));
	if (portfoliogroup.startsWith("@"))
		portfoliogroup = portfoliogroup.substring(1);
	//---- get portfoliogroupid ----------
	var groupid = "";
	var url = serverBCK_API+"/portfoliogroups";
	$.ajax({
		async : false,
		type : "GET",
		dataType : "xml",
		url : url,
		success : function(data) {
			var groups = $("group",data);
			for (var k=0;k<groups.length;k++){
				if ($('label',groups[k]).text().indexOf(portfoliogroup)>-1 || $(groups[k]).attr("id")==portfoliogroup) {
					groupid = $(groups[k]).attr("id");
					//---- delete group --------------
					$.ajax({
						async : false,
						type : 'DELETE',
						dataType : "text",
						url : serverBCK_API+"/portfoliogroups?group="+groupid,
						data : "",
						success : function(data) {
							ok = true;
							$("#batch-log").append("<br>- DeletePortfolioGroup - portfoliogroup : "+portfoliogroup);
						},
						error : function(data) {
							$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in DeletePortfolioGroup - portfoliogroup : "+portfoliogroup);
						}
					});
				}
			}
		},
		error : function(data) {
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in DeletePortfolioGroup - portfoliogroup:"+portfoliogroup);
		}
	});
	if (!ok) g_batch_error.push("delete-portfoliogroup");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Share with UserGroup ------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['share-usergroup'] = function shareUserGroup(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var role = "";
	var treeref = $(node).attr("select");
	var role = getTxtvals($("role",node));
	var usergroupname = getTxtvals($("groupname",node));
	var usergroupid = get_usergroupid(usergroupname);
	
	$.ajax({
		async : false,
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/usersgroups?group="+usergroupid,
		success : function(data) {
			var users = "<users>" + $($("users",data)[0]).html() + "</users>";
			if (users.length>20) {
				//---- get role groupid ----------
				var groupid = "";
				var url = serverBCK_API+"/rolerightsgroups?portfolio="+g_trees[treeref].id+"&role="+role;
				$.ajax({
					async : false,
					type : "GET",
					contentType: "text/html",
					dataType : "text",
					url : url,
					success : function(data) {
						groupid = data;
						//---- share tree --------------
						var url = serverBCK_API+"/rolerightsgroups/rolerightsgroup/" + groupid + "/users";
						$.ajax({
							async : false,
							type : "POST",
							contentType: "application/xml",
							dataType : "xml",
							url : url,
							data : users,
							success : function(data) {
								ok = true;
								$("#batch-log").append("<br>tree shared with usergroup  ("+g_trees[treeref].code+") - usergroup:"+usergroupname+" - role:"+role);
							},
							error : function(data) {
								$("#batch-log").append("<br>- <span class='danger'>ERROR</span> tree shared with usergroup  ("+g_trees[treeref].code+") - usergroup:"+usergroupname+" - role:"+role);
							}
						});
					},
					error : function(data) {
						$("#batch-log").append("<br>- <span class='danger'>ERROR</span> tree shared with usergroup  ("+g_trees[treeref].code+") - usergroup:"+usergroupname+" - role:"+role);
					}
				});
			} else {
				if (error)
					$("#batch-log").append("<br>***<span class='danger'>ERROR</span> EMPTY GROUP - tree shared with usergroup  ("+g_trees[treeref].code+") - usergroup:"+usergroupname+" - role:"+role);
				else
					$("#batch-log").append("<br>*** EMPTY GROUP - tree shared with usergroup  ("+g_trees[treeref].code+") - usergroup:"+usergroupname+" - role:"+role);
			}
		},
		error : function(data) {
			$("#batch-log").append("<br>- <span class='danger'>ERROR</span> tree shared with usergroup  ("+g_trees[treeref].code+") - usergroup:"+usergroupname+" - role:"+role);
		}
	});
	if (!ok && error) g_batch_error.push("share-usergroup");
	return ok;
}



//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Unshare with UserGroup ----------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['unshare-usergroup'] = function unshareUserGroup(node)
//=================================================
{
	var ok = false;
	var treeref = $(node).attr("select");
	var role = getTxtvals($("role",node));
	var usergroupname = getTxtvals($("groupname",node));
	var usergroupid = get_usergroupid(usergroupname);
	$.ajax({
		async : false,
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/usersgroups?group="+usergroupid,
		success : function(data) {
			var users = $("user",data);
			var groupid = "";
			var url = serverBCK_API+"/rolerightsgroups?portfolio="+g_trees[treeref].id+"&role="+role;
			$.ajax({
				async : false,
				type : "GET",
				contentType: "text/html",
				dataType : "text",
				url : url,
				success : function(data) {
					groupid = data;
					for (var i=0; i<users.length; i++){
						var userid = $(users[i]).attr('id');
						var url = serverBCK_API+"/rolerightsgroups/rolerightsgroup/" + groupid + "/users/user/"+userid;
						$.ajax({
							async : false,
							type : "DELETE",
							contentType: "application/xml",
							dataType : "xml",
							url : url,
							data : "",
							success : function(data) {
								ok = true;
								$("#batch-log").append("<br>tree with usergroup unshared ("+g_trees[treeref].code+") - usergroup:"+usergroupname+" - userid:"+userid+" - role:"+role);
							},
							error : function(jqxhr,textStatus) {
								$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in usergroup unshared ("+g_trees[treeref].code+") - usergroup:"+usergroupname+" - userid:"+userid+" - role:"+role);
							}
						});
					}
				},
				error : function(data) {
					$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in usergroup unshared ("+g_trees[treeref].code+") - usergroup:"+usergroupname+" - userid:"+userid+" - role:"+role);
				}
			});
		},
		error : function(data) {
			$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in usergroup unshared ("+g_trees[treeref].code+") - usergroup:"+usergroupname+" - userid:"+userid+" - role:"+role);
		}
	});
	if (!ok) g_batch_error.push("unshare-usergroup");
	return ok;
}


//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Share Groups --------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['share-groups'] = function shareGroups(node)
//=================================================
{
	var ok = false;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var role = getTxtvals($("role",node));
	var usergroup = getTxtvals($("usergroup",node));
	var usergroupid = get_usergroupid(usergroup);
	var portfoliogroup = getTxtvals($("portfoliogroup",node));
	var portfoliogroupid = get_portfoliogroupid(portfoliogroup);
	$.ajax({
		async : false,
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/portfoliogroups?group="+portfoliogroupid,
		success : function(data) {
			var portfolios = $("portfolio",data);
			if (portfolios.length>0) {
				$.ajax({
					async : false,
					type : "GET",
					dataType : "xml",
					url : serverBCK_API+"/usersgroups?group="+usergroupid,
					success : function(data) {
						var users = "<users>" + $($("users",data)[0]).html() + "</users>";
						if (users.length>20) {
							for (var i=0; i<portfolios.length;i++) {
								var portfolioid = $(portfolios[i]).attr("id");
								//---- get role groupid ----------
								var groupid = "";
								var url = serverBCK_API+"/rolerightsgroups?portfolio="+portfolioid+"&role="+role;
								$.ajax({
									async : false,
									type : "GET",
									contentType: "text/html",
									dataType : "text",
									url : url,
									success : function(data) {
										groupid = data;
										//---- share tree --------------
										var url = serverBCK_API+"/rolerightsgroups/rolerightsgroup/" + groupid + "/users";
										$.ajax({
											async : false,
											type : "POST",
											contentType: "application/xml",
											dataType : "xml",
											url : url,
											data : users,
											success : function(data) {
												ok = true;
												$("#batch-log").append("<br>* tree shared - portfoliogroup:"+portfoliogroup+" - usergroup:"+usergroup+" - role:"+role+" - portfolioid:"+portfolioid);
											},
											error : function(data) {
												$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in tree sharing with usergroup  - portfolioid:"+portfolioid+") - usergroup:"+usergroup+" - role:"+role);
											}
										});
									},
									error : function(data) {
										$("#batch-log").append("<br>- <span class='danger'>ERROR</span> role does not exist  - portfolioid:"+portfolioid+" - role:"+role);
									}
								});
							}
						} else {
							if (error)
								$("#batch-log").append("<br>***<span class='danger'>ERROR</span> - Usergroup is empty - usergroup:"+usergroup);
							else
								$("#batch-log").append("<br>***share groups - Usergroup is empty - usergroup:"+usergroup);
						}
					},
					error : function(data) {
						$("#batch-log").append("<br>- <span class='danger'>ERROR</span> - Usergroup does not exist -  - usergroup:"+usergroup);
					}
				});
			} else {
				if (error)
					$("#batch-log").append("<br>*** <span class='danger'>ERROR</span>  - Portfoliogroup is empty - portfoliogroup:"+portfoliogroup);
				else
					$("#batch-log").append("<br>***share-groups  - Portfoliogroup is empty - portfoliogroup:"+portfoliogroup);				
			}
		},		
		error : function(data) {
			$("#batch-log").append("<br>- <span class='danger'>ERROR</span> Portfoliogroup does not exist - portfoliogroup:"+portfoliogroup);
		}
	});
	if (!ok && error) g_batch_error.push("share-groups");
	return ok;
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Update Resource ------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['update-resource'] = function updateResource(node,data)
//=================================================
{
	var ok = 0;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	var type = $(node).attr("type");
	var attributes = $("attribute",node)
	//---------------------
	let nodes = getTargetNodes(node,data,"test",error)
	if (nodes.length>0){
		for (var i=0; i<nodes.length; i++){
			//-------------------
			var nodeid = $(nodes[i]).attr('id');
			var resource = $("asmResource[xsi_type='"+type+"']",nodes[i]);
			for (var j=0; j<attributes.length; j++){
				var attribute_name = $(attributes[j]).attr("name");
				var language_dependent = $(attributes[j]).attr("language-dependent");
				var replace_variable = $(attributes[j]).attr("replace-variable");
				var attribute_value = "";
				if (replace_variable=='Y')
					attribute_value = getTxtvals($("attribute[name='"+attribute_name+"']",node));
				else
					attribute_value = getTxtvalsWithoutReplacement($("attribute[name='"+attribute_name+"']",node));
				if (attribute_value=="TREEREFID"){
						const select = $(node).attr("select");
						const idx = select.lastIndexOf(".");
						let treeref = select.substring(0,idx);
						attribute_value = g_trees[treeref].id;
					}
				if (language_dependent=='Y' && attribute_value!='nochange') {
					if ($("metadata",nodes[i]).attr("multilingual-resource")=="Y") {
						$(attribute_name+"[lang='"+LANG+"']",resource).text(attribute_value);
					} else {
						for (var langcode=0; langcode<languages.length; langcode++) {
							$(attribute_name+"[lang='"+languages[langcode]+"']",resource).text(attribute_value);
						}
					}
				} else {
					if (attribute_value!='nochange')
						$(attribute_name,resource).text(attribute_value);
				}
				if (type=="Calendar" && attribute_name=="text") {
						const format = $("format[lang='"+languages[langcode]+"']",resource).text();
						if (format =="" || format == 'dd/mm/yyyy') {
							const [day, month, year] = attribute_value.split("/");
							const utc = Date.UTC(year, month, day);
							$("utc",resource).text(utc);
						} else {
							const utc = Date.parse(attribute_value);
							$("utc",resource).text(utc);
						}
				}
			}
			var data = "<asmResource xsi_type='"+type+"'>" + $(resource).html() + "</asmResource>";
			var strippeddata = data.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
			//-------------------
			$.ajax({
				async : false,
				type : "PUT",
				contentType: "application/xml",
				dataType : "text",
				data : strippeddata,
				url : serverBCK_API+"/resources/resource/" + nodeid,
				success : function(data) {
					ok++;
					$("#batch-log").append("<br>- resource updated "+type+" - "+ getSemtag(node)+" - "+attribute_value);
				},
				error : function(data) {
					if (error)
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update resource "+type+" - "+ getSemtag(node)+":"+attribute_value);
					else
						$("#batch-log").append("<br>- *** Resource not updated"+type+" - "+ getSemtag(node)+":"+attribute_value);
				}
			});
			//-------------------
		}
	} else {
		if (error)
			$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - update-resource "+type+" -"+getSemtag(node)+"</span>");
		else
			$("#batch-log").append("<br>- ***resource not found - update-resource "+type+" -"+getSemtag(node));
	}
	if (!(ok!=0 && ok == nodes.length) && error) g_batch_error.push("update-resource");
	return (ok!=0 && ok == nodes.length);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Update Node Resource -------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['update-node-resource'] = function updateResource(node,data)
//=================================================
{
	let ok = 0;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	let type = $(node).attr("type");
	//-------------------
	let nodes = getTargetNodes(node,data,"test",error)
	if (nodes.length>0){
		for (let i=0; i<nodes.length; i++){
			//-------------------
			let nodeid = $(nodes[i]).attr('id');
			let resource = $("asmResource[xsi_type='nodeRes']",nodes[i]);
			let oldcode = $("code",resource).text();
			let oldlabel =$("label[lang='"+LANG+"']",resource).text();
			let code = getTxtvals($("newcode",node));
			if (code.indexOf("##oldcode##")>-1)
				code = code.replaceAll("##oldcode##",oldcode);
			if (code.indexOf('function(')>-1) {
				let fct = code.substring(9,code.indexOf(','))
				code = code.substring(code.indexOf(',')+1,code.indexOf(')'));
				code = eval(fct+"('"+code+"')");
			}
//			let label = getTxtvals($("label",node));
//			if (label.indexOf("##oldlabel##")>-1)
//				label = label.replaceAll("##oldlabel##",oldlabel);
			let label_fr = getvarvals($("label-fr",node));
			if (label_fr=="")
				label_fr = getTxtvals($("label-fr",node));
			let label_en = getvarvals($("label-en",node));
			if (label_en=="")
				label_en = getTxtvals($("label-en",node));
			if (label_fr=="")
				label_fr = label_en;
			if (label_en=="")
				label_en = label_fr;
			//--------------------------------
			if (code!="")
				$("code",resource).text(code);
			if (label_fr!="")
					$("label[lang='fr']",resource).text(label_fr);
			if (label_en!="")
					$("label[lang='en']",resource).text(label_en);
			let data = "<asmResource xsi_type='nodeRes'>" + $(resource).html() + "</asmResource>";
			let strippeddata = data.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
			//-------------------
			$.ajax({
				async : false,
				type : "PUT",
				contentType: "application/xml",
				dataType : "text",
				data : strippeddata,
				url : serverBCK_API+"/nodes/node/" + nodeid + "/noderesource",
				success : function(data) {
					ok++;
					$("#batch-log").append("<br>- resource updated ("+nodeid+") type : "+type);
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update resource("+nodeid+" type : "+type);
				}
			});
			//-------------------
		}
	} else {
		if (error)
			$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - update-node-resource - type: "+type+"</span>");
		else
			$("#batch-log").append("<br>- ***NOT FOUND - update-node-resource - type: "+type);
	}
	if (!(ok!=0 && ok == nodes.length) && error) g_batch_error.push("update-node-resource");
	return (ok!=0 && ok == nodes.length);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Update Node Context -------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['update-node-context'] = function updateContext(node,data)
//=================================================
{
	let ok = 0;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	let type = $(node).attr("type");
	//-------------------
	let nodes = getTargetNodes(node,data,"test")
	if (nodes.length>0){
		for (let i=0; i<nodes.length; i++){
			//-------------------
			let nodeid = $(nodes[i]).attr('id');
			let resource = $("asmResource[xsi_type='context']",nodes[i]);
			let oldtext =$("text[lang='"+LANG+"']",resource).text();
			let newtext = getTxtvals($("text",node));
			if (newtext!="") {
				
				if ($("metadata",nodes[i]).attr("multilingual-node")=="Y") {
					$("text[lang='"+LANG+"']",resource).text(newtext);
				} else {
					for (let langcode=0; langcode<languages.length; langcode++) {
						$("text[lang='"+languages[langcode]+"']",resource).text(newtext);
					}
				}
			}
			let data = "<asmResource xsi_type='context'>" + $(resource).html() + "</asmResource>";
			let strippeddata = data.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
			//-------------------
			$.ajax({
				async : false,
				type : "PUT",
				contentType: "application/xml",
				dataType : "text",
				data : strippeddata,
				url : serverBCK_API+"/nodes/node/" + nodeid + "/nodecontext",
				success : function(data) {
					ok++;
					$("#batch-log").append("<br>- context updated ("+nodeid+") type : "+type);
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update context("+nodeid+" type : "+type);
				}
			});
			//-------------------
		}
	} else {
		if (error)
			$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - update-node-context - type: "+type+"</span>");
		else
			$("#batch-log").append("<br>- ***NOT FOUND - update-node-context - type: "+type+"</span>");
	}
	if (!(ok!=0 && ok == nodes.length) && error) g_batch_error.push("update-node-context");
	return (ok!=0 && ok == nodes.length);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------- Update Node - Metadata ----------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['update-node'] = function updateNode(node,data)
//=================================================
{
	let ok = false;
	const type = $(node).attr("type");
	let text = getTxtvals($("text",node));
	const semtag = getSemtag(node);
	//-------------------
	let nodes = getTargetNodes(node,data,"test")
	if (nodes.length>0) {
		ok = true;
		if ($("source",node).length>0){
			const source_select = $("source",node).attr("select");
			const source_idx = source_select.indexOf(".");
			const source_treeref = source_select.substring(0,source_idx);
			const source_semtag = source_select.substring(source_idx+1);
			if (source_semtag=="UUID")
				text = g_trees[source_treeref].id;
		}
		//---------------------------
		if (type=='Metadata'){
			const attribute = $(node).attr("attribute");
			updateMetada(nodes,node,type,semtag,text,attribute)
		}
		if (type=='Metadatawad'){
			const attribute = $(node).attr("attribute");
			updateMetadawad(nodes,node,type,semtag,text,attribute)
		}
		if (type=='Metadataepm'){
			const attribute = $(node).attr("attribute");
			updateMetadaepm(nodes,node,type,semtag,text,attribute)
		}
		if (type=='Field') {//---------------------- for backward compatibility ---------------------
			updateField(nodes,node,type,semtag,text);
		}
		if (type=='Proxy') {//---------------------- for backward compatibility ---------------------
			updateProxy(nodes,node,type,semtag);
		}
		if (type=='Dashboard') {//---------------------- for backward compatibility ---------------------
			updateDashboard(nodes,node,type,semtag,text);
		}
		if (type=='MetadataInline'){//---------------------- for backward compatibility ---------------------
			const attribute = 'inline';
			updateMetada(nodes,node,type,semtag,text,attribute)
		}
		if (type=='MetadatawadQuery') {//---------------------- for backward compatibility ---------------------
			const attribute = 'query';
			updateMetadawad(nodes,node,type,semtag,text,attribute);
		}
		if (type=='MetadatawadMenu') {//---------------------- for backward compatibility ---------------------
			const attribute = 'menuroles';
			updateMetadawad(nodes,node,type,semtag,text,attribute);
		}
		if (type=='NodeResource') {//---------------------- for backward compatibility ---------------------
			updateNodeResource(nodes,node);
		}
		if (type=='Calendar') {//---------------------- for backward compatibility ---------------------
			updateCalendar(nodes,node,text,semtag);
		}
		if (type=='Document') {//---------------------- for backward compatibility ---------------------
			updateDocument(nodes,node,text,semtag);
		}
		if (type=='Rights'){//---------------------- for backward compatibility ---------------------
			const rd = $(node).attr("rd");
			const wr = $(node).attr("wr");
			const dl = $(node).attr("dl");
			const sb = $(node).attr("sb");
			updateRights(nodes,node,role,rd,wr,dl,sb);
		}
	} else {
		$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR</span> in update-resource - tree="+getTreef(node)[1]+" semtag="+getSemtag(node)+" type="+type+" value="+text);
	}
	if (!ok) g_batch_error.push("update-node");
	return ok;

}


//=================================================
function updateMetada(nodes,node,type,semtag,text,attribute)
//=================================================
{
	for (var inode=0;inode<nodes.length;inode++) {
		var nodeid = $(nodes[inode]).attr('id');
		var metadata = $("metadata",nodes[inode]);
		$(metadata).attr(attribute,text);
		var xml = xml2string(metadata[0]);
		$.ajax({
			async : false,
			type : "PUT",
			contentType: "application/xml",
			dataType : "text",
			data : xml,
			nodeid : nodeid,
			semtag : semtag,
			url : serverBCK_API+"/nodes/node/" + nodeid+"/metadata",
			success : function(data) {
				$("#batch-log").append("<br>- resource metadata updated ("+this.nodeid+") - semtag="+this.semtag+" attribute="+attribute+" value="+text);
			},
			error : function(data,nodeid,semtag) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update metadata("+this.nodeid+") - semtag="+this.semantictag+" attribute="+attribute+" value="+text);
			}
		});
	}
}

//=================================================
function updateMetadawad(nodes,node,type,semtag,text,attribute)
//=================================================
{
	if (attribute=="menuroles")
		text = text.replaceAll("<br/>","").replaceAll("<br>","").replaceAll("&amp;","&");
	for (var inode=0;inode<nodes.length;inode++) {
		var nodeid = $(nodes[inode]).attr('id');
		var metadatawad = $("metadata-wad",nodes[inode]);
		$(metadatawad).attr(attribute,text);
		var xml = xml2string(metadatawad[0]);
		if (attribute=="menuroles")
			xml = xml.replaceAll("&amp;","&");
		$.ajax({
			async : false,
			type : "PUT",
			contentType: "application/xml",
			dataType : "text",
			data : xml,
			nodeid : nodeid,
			semtag : semtag,
			url : serverBCK_API+"/nodes/node/" + nodeid+"/metadatawad",
			success : function(data) {
				$("#batch-log").append("<br>- resource metadatawad updated ("+this.nodeid+") - semtag="+this.semtag+" attribute="+attribute+" value="+text);
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update metadatawad("+this.nodeid+") - semtag="+this.semantictag+" attribute="+attribute+" value="+text);
			}
		});
	}
}

//=================================================
function updateMetadaepm(nodes,node,type,semtag,text,attribute)
//=================================================
{
	for (var inode=0;inode<nodes.length;inode++) {
		var nodeid = $(nodes[inode]).attr('id');
		var metadatawad = $("metadata-epm",nodes[inode]);
		$(metadatawad).attr(attribute,text);
		var xml = xml2string(metadatawad[0]);
		$.ajax({
			async : false,
			type : "PUT",
			contentType: "application/xml",
			dataType : "text",
			data : xml,
			nodeid : nodeid,
			semtag : semtag,
			url : serverBCK_API+"/nodes/node/" + nodeid+"/metadataepm",
			success : function(data) {
				$("#batch-log").append("<br>- resource metadataepm updated ("+this.nodeid+") - semtag="+this.semtag+" attribute="+attribute+" value="+text);
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update metadataepm("+this.nodeid+") - semtag="+this.semantictag+" attribute="+attribute+" value="+text);
			}
		});
	}
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Update Rights --------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['update-rights'] = function updateRights(node,data)
//=================================================
{
	let ok = 0;
	let role = $(node).attr("role");
	let rd = $(node).attr("rd");
	let wr = $(node).attr("wr");
	let dl = $(node).attr("dl");
	let sb = $(node).attr("sb");
	//-------------------
	let nodes = getTargetNodes(node,data,"test")
	if (nodes.length>0){
		for (let i=0; i<nodes.length; i++){
			//-------------------
			let nodeid = $(nodes[i]).attr('id');
			let xml = "<node><role name='"+role+"'><right RD='"+rd+"' WR='"+wr+"' DL='"+dl+"' SB='"+sb+"'></right></role></node>"
			$.ajax({
				async : false,
				type : "POST",
				contentType: "application/xml",
				dataType : "text",
				data : xml,
				nodeid : nodeid,
				semtag :  getSemtag(node),
				url : serverBCK_API+"/nodes/node/" + nodeid +"/rights",
				success : function() {
					ok++;
					$("#batch-log").append("<br>- resource rights updated ("+this.nodeid+") - RD="+rd+" WR="+wr+" DL="+dl+" SB="+sb);
				},
				error : function() {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> resource rights updated ("+this.nodeid+") - RD="+rd+" WR="+wr+" DL="+dl+" SB="+sb);
				}
			});
		}
	} else {
		$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR</span> in update rights("+nodeid+") - semtag="+ getSemtag(node));
	}
	if (!(ok!=0 && ok == nodes.length)) g_batch_error.push("update-rights");
	return (ok!=0 && ok == nodes.length);
}


//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Import Node ----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['import-node'] = function importNode(node,data)
//=================================================
{
	let ok = false
	//-------------------- SOURCE --------------------------------------
	let source = $("source",node).text();
	if (source=='') // for backward compatibility
		source = $(node).attr("source");
	let idx_source = source.lastIndexOf(".");
	let srcecode = source.substring(0,idx_source);
	if (srcecode.indexOf('#')>-1)
		srcecode = srcecode.substring(1);
	else
		srcecode = g_trees[srcecode].code;
	let srcetag = replaceBatchVariable(replaceVariable(b_replaceVariable(source.substring(idx_source+1))));
	//------------- Source -----------------------
	const srce_nodes = getSourceNodes(node,null,"srce-test");
	let srceid = "";
	if (srce_nodes.length>0)
		srceid = $(srce_nodes[0]).attr('id');
	//-------------------- TARGET --------------------------------------
	let nodes = getTargetNodes(node,null,"dest-test")
	const treeref= replaceBatchVariable(getTreef(node));
	if (nodes.length>0){
		for (let i=0; i<nodes.length; i++){
			destid = $(nodes[i]).attr('id');
			let urlS ="";
			if (srceid!="")
				urlS = serverBCK_API+"/nodes/node/import/"+destid+"?uuid="+srceid;
			else
				urlS = serverBCK_API+"/nodes/node/import/"+destid+"?srcetag="+srcetag+"&srcecode="+srcecode;
			$.ajax({
				async:false,
				type : "POST",
				dataType : "text",
				url : urlS,
				data : "",
				destid:destid,
				treeref:treeref,
				success : function(data) {
					if (data.indexOf("llegal operation")<0) {
						ok = true;
						if (this.treeref!="" && g_trees[treeref]!=undefined) {
							g_trees[treeref].lastimported.push(data);
							g_trees[treeref].currentnode.push(data);
						}
						g_current_node_uuid = data;
						$("#batch-log").append("<br>- node ("+g_current_node_uuid+") added at ("+this.destid+") - semtag="+getSemtag(node)+ " source="+srcetag);
					} else{
						$("#batch-log").append("<br>- <span class='danger'>ERROR</span> SOURCE NOT FOUND - semtag="+getSemtag(node)+ " source="+srcetag);
					}
				},
				error : function(data) {
					$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in import node("+this.destid+") - semtag="+getSemtag(node)+ " source="+srcetag);
				}
			});
		}
	} else if (getSemtag(node)=="#uuid"){
		const select = $(node).attr("select");
		destid = replaceVariable(b_replaceVariable(treeref)); // select = porfolio_uuid.#uuid
		let urlS = serverBCK_API+"/nodes/node/import/"+destid+"?srcetag="+srcetag+"&srcecode="+srcecode;
		$.ajax({
			async:false,
			type : "POST",
			dataType : "text",
			url : urlS,
			data : "",
			destid:destid,
			treeref:treeref,
			success : function(data) {
				if (data.indexOf("llegal operation")<0) {
					ok = true;
					if (this.treeref!="") {
						g_trees[treeref].lastimported.push(data);
						g_trees[treeref].currentnode.push(data);
					}
					g_current_node_uuid = data;
					$("#batch-log").append("<br>- node ("+g_current_node_uuid+") added at ("+this.destid+") - semtag="+getSemtag(node)+ " source="+srcetag);
				} else{
					$("#batch-log").append("<br>- <span class='danger'>ERROR</span> SOURCE NOT FOUND - semtag="+getSemtag(node)+ " source="+srcetag);
				}
			},
			error : function(data) {
				$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in import node("+this.destid+") - semtag="+getSemtag(node)+ " source="+srcetag);
			}
		});
	}else {
		$("#batch-log").append("<br>- <span class='danger'>ERROR</span> NOT FOUND - semtag="+getSemtag(node)+ " source="+srcetag);
	}
	if (!ok) g_batch_error.push("import-node");
	return ok;

}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Previous Imported Node ----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['previous-imported-node'] = function(node,data)
//=================================================
{
	const select = $(node).attr("select");
	g_trees[select].lastimported.pop();

}
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Move Node ----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['move-node'] = function moveNode(node,data)
//=================================================
{
	let ok = false
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//------------- source -----------------------
	const srce_nodes = getSourceNodes(node,data,"srce-test",error);
	let nodeid = $(srce_nodes[0]).attr('id');;
	//------------ Target --------------------
	const dest_nodes = getTargetNodes(node,data,"dest-test",error);
	let destid = $(dest_nodes[0]).attr('id');;
	//----------------- move node ------------------------
	if (nodeid!=undefined && destid !=undefined) {
		$.ajax({
			async:false,
			type : "POST",
			dataType : "text",
			url : serverBCK_API+"/nodes/node/" + nodeid + "/parentof/"+destid,
			success : function() {
				ok = true;
				$("#batch-log").append("<br>- node moved from -"+getSource(node)+ " to "+getSemtag(node));
			},
			error : function() {
				if (error)
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in move from -"+getSource(node)+ " to "+getSemtag(node));
				else
					$("#batch-log").append("<br>- *** in move from -"+getSource(node)+ " to "+getSemtag(node));
			}
		});
	} else {
		if (error)
			$("#batch-log").append("<br>- ***<span class='danger'>ERROR NOT FOUND</span> in move from -"+getSource(node)+ " to "+getSemtag(node));
		else
			$("#batch-log").append("<br>- *** NOT FOUND in move from -"+getSource(node)+ " to "+getSemtag(node));
	}
	if (!ok && error) g_batch_error.push("move-node");
	return ok;

}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Delete Node ----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['delete-node'] = function deleteNode(node,data)
//=================================================
{
	var ok = 0;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	let nodes = getTargetNodes(node,data,"test")
	if (nodes.length>0){
		for (i=0; i<nodes.length; i++){
			var nodeid = $(nodes[i]).attr('id');
			$.ajax({
				async : false,
				type : "DELETE",
				dataType : "text",
				url : serverBCK_API+"/nodes/node/" + nodeid,
				nodeid : nodeid,
				success : function(data) {
					ok++;
					$("#batch-log").append("<br>- node deleted ("+this.nodeid+")");
				},
				error : function(data) {
					if (error)
						$("#batch-log").append("<br>- *** <span class='danger'>ERROR</span> in deleting node : "+this.nodeid);
					else
						$("#batch-log").append("<br>- *** PB in deleting node : "+this.nodeid);
				}
			});
		}
	} else {
		if (error)
			$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR</span>");
		else
			$("#batch-log").append("<br>- ***NOT FOUND");
	}
	if (!(ok!=0 && ok == nodes.length) && error) g_batch_error.push("delete-node");
	return (ok!=0 && ok == nodes.length);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Show/Hide Node ----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['show-node'] = function showNode(node,data)
//=================================================
{
	var ok = 0;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	let nodes = getTargetNodes(node,data,"test",error)
	if (nodes.length>0){
		for (i=0; i<nodes.length; i++){
			var nodeid = $(nodes[i]).attr('id');
			$.ajax({
				async : false,
				type : "POST",
				dataType : "text",
				url : serverBCK_API+"/nodes/node/" + nodeid + "/action/show",
				nodeid : nodeid,
				success : function(data) {
					ok ++;
					$("#batch-log").append("<br>- node showed ("+this.nodeid+")");
				},
				error : function(data) {
					if (error)
						$("#batch-log").append("<br>- *** <span class='danger'>ERROR</span> in showing node : "+this.nodeid);
					else
						$("#batch-log").append("<br>- *** PB in showing node : "+this.nodeid);
				}
			});
		}
	} else {
		if (error)
			$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR</span> showing node");
		else
			$("#batch-log").append("<br>- ***NOT FOUND  showing node");
	}
	if (!(ok!=0 && ok == nodes.length) && error) g_batch_error.push("show-node");
	return (ok!=0 && ok == nodes.length);
}

//=================================================
g_actions['hide-node'] = function hideNode(node,data)
//=================================================
{
	var ok = 0;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	let nodes = getTargetNodes(node,data,"test")
	if (nodes.length>0){
		for (i=0; i<nodes.length; i++){
			var nodeid = $(nodes[i]).attr('id');
			$.ajax({
				async : false,
				type : "POST",
				dataType : "text",
				url : serverBCK_API+"/nodes/node/" + nodeid + "/action/hide",
				nodeid : nodeid,
				success : function(data) {
					ok++;
					$("#batch-log").append("<br>- node hidden ("+this.nodeid+")");
				},
				error : function(data) {
					if (error)
						$("#batch-log").append("<br>- *** <span class='danger'>ERROR</span> in hiding node : "+this.nodeid);
					else
						$("#batch-log").append("<br>- *** PB in hiding node : "+this.nodeid);
				}
			});
		}
	} else {
		if (error)
			$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR</span> showing node");
		else
			$("#batch-log").append("<br>- ***NOT FOUND showing node");
	}
	if (!(ok!=0 && ok == nodes.length) && error) g_batch_error.push("hide-node");
	return (ok!=0 && ok == nodes.length);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Moveup Node ---------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['moveup-node'] = function moveupNode(node,data)
//=================================================
{
	var ok = 0;
	let nodes = getTargetNodes(node,data,"test")
	if (nodes.length>0){
		for (i=0; i<nodes.length; i++){
			var nodeid = $(nodes[i]).attr('id');
			$.ajax({
				async : false,
				type : "POST",
				dataType : "text",
				semtag: getSemtag(node),
				url : serverBCK_API+"/nodes/node/" + nodeid + "/moveup",
				success : function() {
					ok++;
					$("#batch-log").append("<br>- node moved up - nodeid("+this.semtag+")");
				},
				error : function() {
					$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in moveup node - "+nodeid+"("+this.semtag+")");
				}
			});
		}
	} else {
		$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR</span>");
	}
	if (!(ok!=0 && ok == nodes.length)) g_batch_error.push("moveup-node");
	return (ok!=0 && ok == nodes.length);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Reload Node ---------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['reload-node'] = function (node,data)
//=================================================
{
	var ok = 0;
	//-----------------
	let error = false;
	const strerror = $(node).attr("not-error");
	if (strerror==undefined || strerror=='@1' || strerror=='')
		error = true
	//-----------------
	if (strerror==undefined || strerror=='@1')
		error = true
	let nodes = getTargetNodes(node,data,"test")
	if (nodes.length>0){
		for (i=0; i<nodes.length; i++){
			const nodeid = $(nodes[i]).attr('id');
//			const parentid = $($(UICom.structure.ui[nodeid].node).parent()).attr('id');
			if (UICom.structure.ui[nodeid]!=undefined) { // node loaded
				$.ajax({
					async: false,
					type : "GET",
					dataType : "xml",
					url : serverBCK_API+"/nodes/node/" + nodeid,
	//				parentid : parentid,
					success : function(data) {
						UICom.parseStructure(data,false,this.parentid);
						$("#"+nodeid,g_portfolio_current).replaceWith($(":root",data));
						ok++;
						$("#batch-log").append("<br>- node reloaded - nodeid("+nodeid+")");
					},
					error : function() {
						if (error)
							$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in reload-node - "+nodeid);
						else
							$("#batch-log").append("<br>- *** PB in reload-node - "+nodeid);
					}
				});
			} else {
				ok++; // node not loaded - no rights to access the node
			}
		}
	} else {
		if (error)
			$("#batch-log").append("<br>- ***NOT FOUND reload-node <span class='danger'>ERROR</span>");
		else
			$("#batch-log").append("<br>- ***NOT FOUND reload-node");
	}
	if (!(ok!=0 && ok == nodes.length)) g_batch_error.push("reload-node");
	return (ok!=0 && ok == nodes.length);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Reload Unit ---------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['reload-unit'] = function (node,data)
//=================================================
{
	var ok = 1;
	UIFactory.Node.reloadUnit();
	return (ok!=0);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Batch Log -----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['clear-log'] = function (node,data)
//=================================================
{
	var ok = 1;
	$("#batch-log").html("");
	return (ok!=0);
}

//=================================================
g_actions['hide-log'] = function (node,data)
//=================================================
{
	var ok = 1;
	$("#batch-log").hide();
	$("#show-log-check-button").show();
	return (ok!=0);
}

//=================================================
g_actions['write-log'] = function (node,data)
//=================================================
{
	var ok = 1;
	let text = "<br>" + getTxtvals($("text",node));
	$("#batch-log").append(text);
	return (ok!=0);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- Submitall -----------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['submitall'] = function submitall(node,data)
//=================================================
{
	var ok = 0;
	let nodes = getTargetNodes(node,data,"test")
	if (nodes.length>0){
		for (var i=0; i<nodes.length; i++){
			//-------------------
			var nodeid = $(nodes[i]).attr('id');
		//-------------------
			$.ajax({
				async : false,
				type : "POST",
				contentType: "application/xml",
				dataType : "text",
				url : serverBCK_API+"/nodes/node/" + nodeid + "/action/submitall",
				success : function(data) {
					ok++;
					$("#batch-log").append("<br>- node submitted ("+nodeid+")");
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in submitall("+nodeid+")");
				}
			});
			//-------------------
		}
	} else {
		$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - submitall</span>");
	}
	if (!(ok!=0 && ok == nodes.length)) g_batch_error.push("submitall");
	return (ok!=0 && ok == nodes.length);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- UPDATE-PROXY --------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['update-proxy'] = function update_proxy(node,data)
//=================================================
{
	var ok = 0;
	//------------- Source -----------------------
	const srce_nodes = getSourceNodes(node,data,"srce-test");
	var sourceid = $(srce_nodes[0]).attr('id');;
	//------------ Target --------------------
	const nodes = getTargetNodes(node,data,"dest-test");
	//----------------------------------------
	if (nodes.length>0){	
		for (i=0; i<nodes.length; i++){
			var targetid = $(nodes[i]).attr('id');
			//----- get target ----------------
			var resource = $("asmResource[xsi_type='Proxy']",nodes[i]);
			$("code",resource).text(sourceid);
			$("value",resource).text(sourceid);
			var xml = "<asmResource xsi_type='Proxy'>" + $(resource).html() + "</asmResource>";
			var strippeddata = xml.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
			//----- update target ----------------
			$.ajax({
				async : false,
				type : "PUT",
				contentType: "application/xml",
				dataType : "text",
				data : strippeddata,
				targetid : targetid,
				sourceid : sourceid,
				url : serverBCK_API+"/resources/resource/" + targetid,
				success : function(data) {
					ok++;
					$("#batch-log").append("<br>- resource updated target : "+this.targetid+" - srce: "+this.sourceid);
					//===========================================================
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update proxy");
				}
			});
		}
	} else {
		$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - update-proxy</span>");
	}
	if (!(ok!=0 && ok == nodes.length)) g_batch_error.push("update-proxy");
	return (ok!=0 && ok == nodes.length);
}

//=================================================
g_actions['update-proxy-byid'] = function (node,data)
//=================================================
{
	var ok = 0;
	//------------- Source -----------------------
	let sourceid =  replaceVariable(replaceBatchVariable($("source",node).text()));
	//------------ Target --------------------
	const nodes = getTargetNodes(node,data,"dest-test");
	//----------------------------------------
	if (nodes.length>0){	
		for (i=0; i<nodes.length; i++){
			var targetid = $(nodes[i]).attr('id');
			//----- get target ----------------
			var resource = $("asmResource[xsi_type='Proxy']",nodes[i]);
			$("code",resource).text(sourceid);
			$("value",resource).text(sourceid);
			var xml = "<asmResource xsi_type='Proxy'>" + $(resource).html() + "</asmResource>";
			var strippeddata = xml.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
			//----- update target ----------------
			$.ajax({
				async : false,
				type : "PUT",
				contentType: "application/xml",
				dataType : "text",
				data : strippeddata,
				targetid : targetid,
				sourceid : sourceid,
				url : serverBCK_API+"/resources/resource/" + targetid,
				success : function(data) {
					ok++;
					$("#batch-log").append("<br>- resource updated target : "+this.targetid+" - srce: "+this.sourceid);
					//===========================================================
				},
				error : function(data) {
					$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update proxy");
				}
			});
		}
	} else {
		$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - update-proxy</span>");
	}
	if (!(ok!=0 && ok == nodes.length)) g_batch_error.push("update-proxy");
	return (ok!=0 && ok == nodes.length);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- UPDATE-URL2UNIT -----------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['update-url2unit'] = function update_url2unit(node,data)
//=================================================
{
	var ok = 0;
	//------------- Source -----------------------
	const srce_nodes = getSourceNodes(node,data,"srce-test");
	var sourceid = $(srce_nodes[0]).attr('id');;
	//------------ Target --------------------
	const nodes = getTargetNodes(node,data,"dest-test");
	//----------------------------------------
	if (nodes.length>0){	
			for (i=0; i<nodes.length; i++){
				ok++;
				var targetid = $(nodes[i]).attr('id');
				//----- get target ----------------
				var resource = $("asmResource[xsi_type='URL2Unit']",nodes[i]);
				$("uuid",resource).text(sourceid);
				var xml = "<asmResource xsi_type='URL2Unit'>" + $(resource).html() + "</asmResource>";
				var strippeddata = xml.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
				//----- update target ----------------
				$.ajax({
					async : false,
					type : "PUT",
					contentType: "application/xml",
					dataType : "text",
					data : strippeddata,
					targetid : targetid,
					sourceid : sourceid,
					url : serverBCK_API+"/resources/resource/" + targetid,
					success : function(data) {
						ok++;
						$("#batch-log").append("<br>- URL2Unit updated target : "+this.targetid+" - srce: "+this.sourceid);
						//===========================================================
					},
					error : function(data) {
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update url2unit");
					}
				});
			}
	} else {
		$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - update-url2unit</span>");
	}
	if (!(ok!=0 && ok == nodes.length)) g_batch_error.push("update-url2unit");
	return (ok!=0 && ok == nodes.length);


}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------- UPDATE-URL2PORTFOLIO ------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['update-url2portfolio'] = function update_url2portfolio(node,data)
//=================================================
{
	var ok = 0;
	//------------ Source --------------------
	var treeref = $("source",node).text();
	var sourceid = (treeref=="" || treeref==" " || treeref.charCodeAt(0)==160) ? "" : g_trees[treeref].id;
	//------------ Target --------------------
	const nodes = getTargetNodes(node,data,"dest-test");
	//----------------------------------------
	if (nodes.length>0){	
			for (let i=0; i<nodes.length; i++){
				var targetid = $(nodes[i]).attr('id');
				//----- get target ----------------
				var resource = $("asmResource[xsi_type='URL2Portfolio']",nodes[i]);
				$("uuid",resource).text(sourceid);
				var xml = "<asmResource xsi_type='URL2Portfolio'>" + $(resource).html() + "</asmResource>";
				var strippeddata = xml.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
				//----- update target ----------------
				$.ajax({
					async : false,
					type : "PUT",
					contentType: "application/xml",
					dataType : "text",
					data : strippeddata,
					targetid : targetid,
					sourceid : sourceid,
					url : serverBCK_API+"/resources/resource/" + targetid,
					success : function(data) {
						ok++;
						$("#batch-log").append("<br>- URL2Portfolio updated target : "+this.targetid+" - srce: "+this.sourceid);
						//===========================================================
					},
					error : function(data) {
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update-url2portfolio");
					}
				});
			}
	} else {
		$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - update-url2portfolio</span>");
	}
	if (!(ok!=0 && ok == nodes.length)) g_batch_error.push("update-url2portfolio");
	return (ok!=0 && ok == nodes.length);
}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ Batch - Test ---------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
g_actions['test'] = function (node)
//=================================================
{
	var ok = false;
	var test = $(node).attr("toeval");
	try {
		test = replaceVariable(replaceBatchVariable(test));
		ok = eval(test);
		$("#batch-log").append("<br>- TEST -"+ test +" = " + ok);
	}
	catch(err) {
		ok = false;
	}
//	if (!ok) g_batch_error.push("test");
	return ok;

}

//=============================================================================
//=============================================================================
//====================== JSFUNCTION ===========================================
//=============================================================================
//=============================================================================


//==================================
g_actions['jsfunction'] = function (node)
//==================================
{
	var ok = false;
	var jsfunction = $(node).attr("function");
	try {
		jsfunction = replaceVariable(replaceBatchVariable(jsfunction));
		eval("ok="+jsfunction);
		$("#batch-log").append("<br>- JS Function -"+ jsfunction +" = " + ok);
	}
	catch(err) {
		ok = false;
	}
	if (!ok) g_batch_error.push("jsfunction");
	return ok;

}

//=============================================================================
//=============================================================================
//====================== Variable =============================================
//=============================================================================
//=============================================================================

//==================================
g_actions['variable-value'] = function (node)
//==================================
{
	var ok = false
	//-----------------------------------
	var text = "";
	var text = getvarvals($("text",node));
	if (text=="")
		text = getTxtvals($("text",node));
	var varlabel = $(node).attr("varlabel");
	g_variables[varlabel] = text;
	$("#batch-log").append("<br>- Variable "+varlabel+" = "+text);
	//-----------------------------------
}

//==================================
g_actions['variable-table'] = function (node)
//==================================
{
	var ok = false
	//-----------------------------------
	var text = "";
	var text = getvarvals($("text",node));
	if (text=="")
		text = getTxtvals($("text",node));
	const varlabel = $(node).attr("varlabel");
	if (g_variables[varlabel]==undefined)
		g_variables[varlabel] = [];
	g_variables[varlabel][g_variables[varlabel].length] = text;
	$("#batch-log").append("<br>- Variable "+varlabel+" = "+text);
	//-----------------------------------
}

//==================================
g_actions['batch-variable'] = function (node,data)
//==================================
{
	//-----------------------------------
	var text = "";
	var varlabel = $(node).attr("varlabel");
	//-----------------------------------
	var test = $(node).attr("test");
	if (test!=undefined) {
		test = replaceVariable(test);
		if (test.indexOf("'value':")<0)
			test = getTest(test);
		test = replaceBatchVariable(test,node);
	}
	//------------------------------------
	var source = $("source",node).text();
	var srce_idx = source.lastIndexOf(".");
	var srce_treeref = source.substring(0,srce_idx);
	var srce_semtag = source.substring(srce_idx+1);
	srce_semtag = replaceBatchVariable(replaceVariable(srce_semtag));
	//------------- source -----------------------
	const srce_nodes = getSourceNodes(node,data);
	var nodeid = $(srce_nodes[0]).attr('id');;

/*
	//------------- source -----------------------
	var nodeid = "";
	if (source.indexOf('#current_node')+source.indexOf('#uuid')>-2){
		if (source.indexOf('#current_node')>-1) {
			if (srce_treeref!="")
				nodeid = g_trees[srce_treeref].currentnode[g_trees[srce_treeref].currentnode.length-1];
			else 
				nodeid = g_current_node_uuid;
		} else
			nodeid = replaceVariable(b_replaceVariable(treeref)); // select = porfolio_uuid.#uuid
	} else if (source.indexOf('#current_portfolio')>-1){
		nodeid = g_trees[srce_treeref].id;
	} else {
		//------------  --------------------
		var url = "";
		if (srce_treeref.indexOf("#")>-1)
			url = serverBCK_API+"/nodes?portfoliocode=" + srce_treeref.substring(1) + "&semtag="+srce_semtag;	
		else
			url = serverBCK_API+"/nodes?portfoliocode=" + g_trees[srce_treeref].code + "&semtag="+srce_semtag;
		//--------------------------------
		var nodes ='';
		$.ajax({
			async: false,
			type : "GET",
			dataType : "xml",
			url : url,
			success : function(data) {
				nodes = $("node",data);
				UICom.parseStructure(data,false);
				if (test!=undefined)
					nodes = evalTest(test,nodes);
				if (nodes.length>0){
					nodeid = $(nodes[0]).attr('id');
				} else {
					//$("#batch-log").append("<br>- <span class='danger'>ERROR </span> in move NOT FOUND - source="+source);
				}
			},
			error : function(data) {
				$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in variable - source="+source);
			}
		});
	}
	*/
	//---------- node-resource -----------
	//------------------------------------
	const select = $(node).attr("select");
	if (select!=undefined && select.length>0) {
		//---------- node-resource -----------
		if (select=='resource') {
			text = UICom.structure.ui[nodeid].resource.getView("dashboard_"+nodeid,null,null,true);
			
		}
		else if (select=='resource code') {
			text = UICom.structure.ui[nodeid].resource.getCode();
		}
		else if (select=='resource value') {
			text = UICom.structure.ui[nodeid].resource.getValue("dashboard_value_"+nodeid);
			prefix_id += "value_";
		}
		else if (select=='resource label') {
			text = UICom.structure.ui[nodeid].resource.getLabel();
		}
		else if (select=='resource utc') {
			const attributes = UICom.structure.ui[nodeid].resource.getAttributes();
			text =attributes['utc'];
			}
		else if (select=='filename') {
				const attributes = UICom.structure.ui[nodeid].resource.getAttributes();
				text =attributes['filename'];
			}
		else if (select=='node label') {
			text = UICom.structure.ui[nodeid].getLabel();
		}
		else if (select=='node code') {
			text = UICom.structure.ui[nodeid].getCode();
		}
		else if (select=='node value') {
			text = UICom.structure.ui[nodeid].getValue();
		}
		else if (select=='resourcelastmodified') {
			text = new Date(parseInt(UICom.structure.ui[nodeid].resource.lastmodified_node.text())).toLocaleString();
		}
		else if (select=='nodelastmodified') {
			text = new Date(parseInt(UICom.structure.ui[nodeid].lastmodified_node.text())).toLocaleString();
		}
		else if (select=='uuid') {
			text = nodeid;
		}
		else if (select=='node context') {
			text = UICom.structure.ui[nodeid].getContext("dashboard_context_"+nodeid);
			prefix_id += "context_";
		}
	}
	//------------------------------
	$("#batch-log").append("<br>- Variable " + varlabel + " = " + text );
	g_variables[varlabel] = text;
}

//=============================================================================
//=============================================================================
//====================== EMAIL =============================================
//=============================================================================
//=============================================================================

//==================================
g_actions['send-email'] = function (node)
//==================================
{
	let ok = false
	//-----------------------------------
	const subject = getTxtvals($("subject",node));
	let message = getTxtvals($("message",node));
	const elt = document.createElement("p");
	elt.textContent = message;
	message = elt.innerHTML;
	message = message.replace(/..\/..\/..\/..\/..\/../g, window.location.protocol+"//"+window.location.host);

	const email = getTxtvals($("email",node));
	ok = sendEmail(email,subject,message,null,null,false);
	if (ok)
		$("#batch-log").append("<br>- email to: "+email+ " sent");
	else
		$("#batch-log").append("<span class='danger'>ERROR <span> - send-email: "+email+ " error");
	//-----------------------------------
	if (!ok) g_batch_error.push("send-email");
	return ok;

}

//=============================================================================
//=============================================================================
//====================== FOR-EACH-NODE ========================================
//=============================================================================
//=============================================================================

//==================================
g_actions['for-each-node'] = function (node)
//==================================
{
	//-----------------------------------
	var test = $(node).attr("test");
	if (test!=undefined) {
		test = replaceVariable(test);
		if (test.indexOf("'value':")<0)
			test = getTest(test);
		test = replaceBatchVariable(test,node);
	}
	//------------------------------------
	var source = $(node).attr("source");
	var srce_idx = source.lastIndexOf(".");
	var srce_treeref = source.substring(0,srce_idx);
	if (srce_treeref.indexOf(".")>-1)
		srce_treeref = srce_treeref.substring(0,srce_treeref.indexOf("."));
	var srce_semtag = source.substring(srce_idx+1);
	srce_semtag = replaceBatchVariable(replaceVariable(srce_semtag))
	$("#batch-log").append("<br>- for-each-node "+srce_semtag);
	//------------- source -----------------------
	if (source.indexOf('#current_node')+source.indexOf('#uuid')>-2){
		//---------------------------
		if (source.indexOf('#current_node')>-1) {
			if (srce_treeref!="" && g_trees[srce_treeref]!=undefined)
				nodeid = g_trees[srce_treeref].currentnode[g_trees[srce_treeref].currentnode.length-1];
			else
				nodeid = g_current_node_uuid;
		} else
			nodeid = replaceVariable(replaceBatchVariable(srce_treeref)); // select = porfolio_uuid.#uuid
		//---------------------------
		$.ajax({
			async : false,
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/nodes/node/"+nodeid,
			success : function(data) {
				let nodes = [];
				if (srce_semtag!=undefined && srce_semtag!='#uuid') {
					nodes = $("*:has(>metadata[semantictag*='"+srce_semtag+"'])",data);
				} else {
//					nodes.push(UICom.structure.ui[nodeid].nodeid);
					nodes.push(nodeid);
				}
				if (test!=undefined)
					nodes = evalTest(test,nodes);
				$("#batch-log").append("<br>" + nodes.length + " node(s)");
				let actions = $(node).children();
				$("#batch-log").append("<br>Actions : ");
				for (let j=0; j<actions.length;j++){
					$("#batch-log").append($(actions[j])[0].tagName+" / ");
				}
				let previous_node_uuid ="";
				if (srce_treeref!="" && g_trees[srce_treeref]!=undefined)
					lastimported = g_trees[srce_treeref].lastimported[g_trees[srce_treeref].lastimported.length-1];
				for (let i=0; i<nodes.length; i++){
					$("#batch-log").append("<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;--------- node :"+(i+1)+" - "+srce_semtag);
					let nodeid = $(nodes[i]).attr('id');
					if (nodeid==undefined)
						nodeid = nodes[i];
					if (srce_treeref!="" && g_trees[srce_treeref]!=undefined){
						g_trees[srce_treeref].currentnode.push(nodeid);
					}
					previous_node_uuid = g_current_node_uuid;
					g_current_node_uuid = nodeid;
					$.ajax({
						async : false,
						type : "GET",
						dataType : "xml",
						url : serverBCK_API+"/nodes/node/"+nodeid,
						success : function(data) {
							UICom.parseStructure(data,false);
							for (let j=0; j<actions.length;j++){
								var tagname = $(actions[j])[0].tagName;
								$("#batch-log").append("<br>------------- "+tagname+" -----------------");
								g_actions[tagname](actions[j],data);
							}
						},
						error : function(data) {
							$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - for-each-node "+srce_semtag+"</span>");
						}
					});
					if (srce_treeref!="" && g_trees[srce_treeref]!=undefined) {
						g_current_node_uuid = g_trees[srce_treeref].currentnode.pop();
					} else
						g_current_node_uuid = previous_node_uuid;
				}
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - for-each-node "+srce_semtag+"</span>");
			}
		});
	} else {
		//------------  --------------------
		var url = "";
		if (srce_treeref.indexOf("#")>-1)
			url = serverBCK_API+"/nodes?portfoliocode=" + srce_treeref.substring(1) + "&semtag="+srce_semtag;	
		else
			url = serverBCK_API+"/nodes?portfoliocode=" + g_trees[srce_treeref].code + "&semtag="+srce_semtag;
		//--------------------------------
		$.ajax({
			async: false,
			type : "GET",
			dataType : "xml",
			url : url,
			success : function(data) {
				UICom.parseStructure(data,false);
				let nodes = $("node",data);
				if (test!=undefined)
					nodes = evalTest(test,nodes);
				$("#batch-log").append("<br>" + nodes.length + " node(s)");
				let actions = $(node).children();
				$("#batch-log").append("<br>Actions : ");
				for (let j=0; j<actions.length;j++){
					$("#batch-log").append($(actions[j])[0].tagName+" / ");
				}
				let previous_node_uuid ="";
				if (srce_treeref!="")
					lastimported = g_trees[srce_treeref].lastimported[g_trees[srce_treeref].lastimported.length-1];
				for (let i=0; i<nodes.length; i++){
					$("#batch-log").append("<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;--------- node : "+(i+1)+" - "+srce_semtag);
					const nodeid = $(nodes[i]).attr('id');
					if (srce_treeref!="") {
						g_trees[srce_treeref].currentnode.push(nodeid);
					}
					previous_node_uuid = g_current_node_uuid;
					g_current_node_uuid = nodeid;
					$.ajax({
						async : false,
						type : "GET",
						dataType : "xml",
						url : serverBCK_API+"/nodes/node/"+nodeid,
						success : function(data) {
							UICom.parseStructure(data,false);
							for (let j=0; j<actions.length;j++){
								var tagname = $(actions[j])[0].tagName;
								$("#batch-log").append("<br>------------- "+tagname+" -----------------");
								g_actions[tagname](actions[j],data);
							}
						},
						error : function(data) {
							$("#batch-log").append("<br>- ***NOT FOUND <span class='danger'>ERROR - for-each-node "+srce_semtag+"</span>");
						}
					});
					if (srce_treeref!="") {
						g_current_node_uuid = g_trees[srce_treeref].currentnode.pop();
					} else
						g_current_node_uuid = previous_node_uuid;
				}
			},
			error : function() {
				$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in for-each-node - source="+source);
			}
		});
	}
	$("#batch-log").append("<br>---- end of for-each-node "+srce_semtag);
}


//==========================================================================
//==========================================================================
//==========================================================================
//==========================================================================
//==========================================================================
//==========================================================================
//==========================================================================

//=================================================
function processCode()
//=================================================
{
	
	g_json = {};
	g_json['lines'] = [];
	g_json['lines'][0] = 'no_json';// there is no json
	var model_code = $("#batch-model_code").val();
	getModelAndProcess(model_code);
}

//=================================================
function getModelAndProcess(model_code)
//=================================================
{
	model_code = replaceVariable(model_code)
	g_batch_error = [];
	$.ajax({
		async : false,
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/portfolios/portfolio/code/"+model_code + "?resources=true",
		success : function(data) {
			setVariables(data);
			var portfoliologcode = "";
			if ($("asmContext:has(metadata[semantictag='portfoliologcode'])",data).length>0)
				portfoliologcode = replaceVariable($("text[lang='"+LANG+"']",$("asmResource[xsi_type='Field']",$("asmContext:has(metadata[semantictag='portfoliologcode'])",data))).text());
			var nodeid = $("asmRoot",data).attr("id");
			// ---- transform karuta portfolio to batch model
			var urlS = serverBCK_API+"/nodes/"+nodeid+"?xsl-file="+appliname+"/karuta/xsl/karuta2batch.xsl&lang="+LANG;
			$.ajax({
				async : false,
				type : "GET",
				dataType : "xml",
				url : urlS,
				success : function(data) {
					g_xmlDoc = data;
					processAll(model_code,portfoliologcode);
				}
			 });
		}
	});
	if (g_batch_error.length>0) {
		$("#batch-info").append ("<br>=== "+karutaStr[languages[LANGCODE]]['error-script']+" ===");
		for (let i=0;i<g_batch_error.length;i++) {
			$("#batch-info").append ("<br> - " + g_batch_error[i]);
		}

	}
}

//==============================
function get_list_portfoliosgroups()
//==============================
{
	$.ajax({
		async : false,
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/portfoliogroups",
		data: "",
		success : function(data) {
			UIFactory["PortfoliosGroup"].parse(data);
		}
	});
}

//==============================
function get_portfoliogroupid(groupname)
//==============================
{
	var groupid = null;
	get_list_portfoliosgroups();
	for (var i=0;i<portfoliogroups_list.length;i++){
		if (portfoliogroups_list[i].code==groupname){
			groupid = portfoliogroups_list[i].id;
			break;
		}
	}
	return groupid;
}

//==============================
function get_list_usergroups()
//==============================
{
	$.ajax({
		async : false,
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/usersgroups",
		data: "",
		success : function(data) {
			UIFactory.UsersGroup.parse(data);
		}
	});
}

//==============================
function get_usergroupid(groupname)
//==============================
{
	var groupid = null;
	get_list_usergroups();
	for (var i=0;i<usergroups_list.length;i++){
		if (usergroups_list[i].code==groupname){
			groupid = usergroups_list[i].id;
			break;
		}
	}
	return groupid;
}

//==================================================
//==================================================
//=================== BatchForm ====================
//==================================================
//==================================================

//==================================================
async function execBatchForm(nodeid)
//==================================================
{
	$("#edit-window").modal('show');
	$("#message-window-header").html("<div class='danger' style='font-weight:bold;font-size:120%'>ATTENTION</div>");
	$("#message-window-body").html(karutaStr[languages[LANGCODE]]['batch-wait']);
	$("#message-window").show();
	$("#wait-window").modal('show');
	g_execbatch = false;
	let batchformnode = g_portfolio_current;
	if (nodeid!=null)
		batchformnode = $(UICom.structure.ui[nodeid].node);
	var line0 = $("asmUnitStructure:has(metadata[semantictag*='BatchFormLine0'])",batchformnode);
	var lines = $("asmUnitStructure:has(metadata[semantictag*='BatchFormLines'])",batchformnode);
	var model_code_node = $("asmContext:has(metadata[semantictag='model_code'])",batchformnode);
	var model_code_nodeid = $(model_code_node).attr("id");
	var model_code = UICom.structure.ui[model_code_nodeid].resource.getView();
	initBatchVars();
	g_json = getInputsLine(line0);
	g_json['model_code'] = replaceVariable(model_code);
	g_json['lines'] = [];
	g_json.lines[0] = getInputsLine(lines);
	//------------------------------
	display_execBatch();
	//------------------------------
	await attendre(0);
	getModelAndProcess(g_json.model_code);
};

//==================================================
function getInputsLine(node)
//==================================================
{
	let json_line = {};
	let line_inputs = $("asmContext:has(>metadata[semantictag*='BatchFormInput'])",node);
	for ( var j = 0; j < line_inputs.length; j++) {
		let inputid = $(line_inputs[j]).attr('id');
		let variable = UICom.structure.ui[inputid].getCode().trim();
		json_line[variable] = replaceVariable(UICom.structure.ui[inputid].resource.getView(null,'batchform').trim());
	}
	line_inputs = $("asmContext:has(>metadata[semantictag*='BatchFormInputCode'])",node);
	for ( var j = 0; j < line_inputs.length; j++) {
		let inputid = $(line_inputs[j]).attr('id');
		let variable = UICom.structure.ui[inputid].getCode().trim();
		if (UICom.structure.ui[inputid].resource.type=="Get_Resource" || UICom.structure.ui[inputid].resource.type=="Get_Get_Resource")
			json_line[variable] = replaceVariable(UICom.structure.ui[inputid].resource.getCode(null).trim()).trim();
	}
	line_inputs = $("asmContext:has(>metadata[semantictag*='BatchFormInputLabelCode'])",node);
	for ( var j = 0; j < line_inputs.length; j++) {
		var inputid = $(line_inputs[j]).attr('id');
		let variable = UICom.structure.ui[inputid].getCode().trim();
		json_line[variable+"_code"] = replaceVariable(UICom.structure.ui[inputid].resource.getCode(null).trim());
		json_line[variable+"_label"] = replaceVariable(UICom.structure.ui[inputid].resource.getView(null,'batchform').trim());
	}
	line_inputs = $("asmContext:has(>metadata[semantictag*='BatchFormInputLabelCodeValue'])",node);
	for ( var j = 0; j < line_inputs.length; j++) {
		var inputid = $(line_inputs[j]).attr('id');
		let variable = UICom.structure.ui[inputid].getCode().trim();
		json_line[variable+"_code"] = replaceVariable(UICom.structure.ui[inputid].resource.getCode(null).trim());
		json_line[variable+"_label"] = replaceVariable(UICom.structure.ui[inputid].resource.getView(null,'batchform').trim());
		json_line[variable+"_value"] = replaceVariable(UICom.structure.ui[inputid].resource.getValue(null,'batchform').trim());
	}
	return json_line;
};

//==================================
function display_execBatch()
//==================================
{
	$("#main-exec-batch").html('');
	//---------------------
	var js1 = "javascript:$('#edit-window').modal('hide');$('#edit-window-body').html('')";
	var footer = "<button class='btn' onclick=\""+js1+";\">"+karutaStr[LANG]['Close']+"</button>";
	$("#edit-window-footer").html($(footer));
	$("#edit-window-title").html("KARUTA - "+karutaStr[LANG]['batch']);
	$("#edit-window-type").html("");
	var html = "";
	html += "<div id='show-log-check-button' style='float:right;display:none'>"+karutaStr[LANG]['show-hide-log']+" <input type='checkbox' onclick=\"$('#batch-log').toggle()\"></div>";
	html += "<div id='batch-log' style='margin-left:20px;margin-top:20px'></div>";
	html += "<div id='batch-info' style='margin-left:20px;margin-top:20px'></div>";
	$("#edit-window-body").html(html);
	//---------------------
	$('#edit-window').modal('show');
};

//==================================================
function execReport_BatchCSV(parentid,targetid,title,codeReport,display)
//==================================================
{
	if (display==null)
		display = true;
	csvreport = [];
	$.ajaxSetup({async: false});
	var root_node = g_portfolio_current;
	if (codeReport.indexOf("@local")>-1){
		root_node = UICom.structure.ui[parentid].node;
		codeReport = codeReport.substring(0,codeReport.indexOf("@local"))+codeReport.substring(codeReport.indexOf("@local")+6);
	}
	codeReport = replaceVariable(codeReport);
	report_getModelAndPortfolio(codeReport,root_node,null,g_dashboard_models);
	initBatchVars();
	if (csvreport.length>1) {
		var codesLine = csvreport[0].substring(0,csvreport[0].length-1).split(csvseparator);
		g_json = convertCSVLine2json(codesLine,csvreport[1]);
//		g_json['model_code'] = codeBatch;
		if (csvreport.length>3) {
			g_json['lines'] = [];
			codesLine = csvreport[2].substring(0,csvreport[2].length-1).split(csvseparator);
			for (var i=3; i<csvreport.length;i++){
				g_json.lines[g_json.lines.length] = convertCSVLine2json(codesLine,csvreport[i]);
			}
		}
		//------------------------------
		if (display)
			display_execBatch()
		//------------------------------
		getModelAndProcess(g_json.model_code);		
		UIFactory.Node.reloadUnit();
	} else  {
		alertHTML("No report data for batch execution!");
	}
	$.ajaxSetup({async: true});
};

//==================================================
function convertCSVLine2json(codes,csvline)
//==================================================
{
	var items = csvline.split(csvseparator);
	var g_json_line = {};
	for ( var i = 0; i < codes.length; i++) {
		g_json_line[codes[i]] = items[i].trim();
	}
	return g_json_line;
};

//=================================================
function saveLog(model_code,portfoliologcode,logtext)
//=================================================
{
	var text ="<h3>"+model_code+"</h3>"+"<h4>"+new Date().toLocaleString()+"</h4>"+logtext;
	$.ajax({
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/portfolios/portfolio/code/"+portfoliologcode,
		success : function(data) {
			var nodeid = $("asmRoot",data).attr("id");
			// ---- import textfield ---------
			var urlS = serverBCK_API+"/nodes/node/import/"+nodeid+"?srcetag=TextField&srcecode=karuta.karuta-resources";
			$.ajax({
				async:false,
				type : "POST",
				dataType : "text",
				url : urlS,
				data : "",
				success : function(data) {
					// ---- update textfield ---------
					var uuid = data;
					$.ajax({
						type : "GET",
						dataType : "xml",
						url : serverBCK_API+"/nodes/node/" + uuid,
						success : function(data) {
						var resource = $("asmResource[xsi_type='TextField']",data);
						$("text[lang='"+LANG+"']",resource).text(text);
						var data = "<asmResource xsi_type='TextField'>" + $(resource).html() + "</asmResource>";
						var strippeddata = data.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
						//-------------------
						$.ajax({
							async : false,
							type : "PUT",
							contentType: "application/xml",
							dataType : "text",
							data : strippeddata,
							url : serverBCK_API+"/resources/resource/" + uuid,
							success : function(data) {
								$("#batch-log").append("<br>--- log saved in "+portfoliologcode+" ---");
							},
							error : function(data) {
								$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in saveLog");
							}
						});
						},
						error : function(data) {
							$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in saveLog");
						}
					});
				},
				error : function(data) {
					$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in saveLog");
				}
			});
		},
		error : function(data) {
			$("#batch-log").append("<br>- <span class='danger'>ERROR</span> Portfolio log does not exist");
		}
	});

}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ EXEC BATCH AT USER CREATION ------------------
//-----------------------------------------------------------------------

//=================================================
function displayExecBatchButton()
//=================================================
{
	var html = "<div id='create-portfolio' class='alert alert-success'>"+g_execbatchbuttonlabel1[LANG]+"</div>";
	$("#main-list").html(html);
	initBatchVars();
	prepareBatch();
	getModelAndProcess(g_json.model_code);

}

//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//------------------------ for backward compatibility ------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------
//-----------------------------------------------------------------------

//=================================================
function updateDocument(nodes,node,semtag)
//=================================================
{
	if (nodes.length>0) {
		//-------------------
		var filename = $("filename",node).text();
		var size = $("size",node).text();
		var type = $("type",node).text();
		var fileid = $("fileid",node).text();
		//-------------------
		var nodeid = $(nodes[0]).attr('id');
		var resource = $("asmResource[xsi_type='Document']",nodes[0]);
		$("filename[lang='"+LANG+"']",resource).text(filename);
		$("size[lang='"+LANG+"']",resource).text(size);
		$("type[lang='"+LANG+"']",resource).text(type);
		$("fileid[lang='"+LANG+"']",resource).text(fileid);
		var data = "<asmResource xsi_type='Document'>" + $(resource).html() + "</asmResource>";
		var strippeddata = data.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
		//-------------------
		nodes = nodes.slice(1,nodes.length);
		$.ajax({
			async : false,
			type : "PUT",
			contentType: "application/xml",
			dataType : "text",
			data : strippeddata,
			url : serverBCK_API+"/resources/resource/" + nodeid,
			success : function(data) {
				$("#batch-log").append("<br>- Document resource updated ("+nodeid+") - semtag="+semtag);
				updateDocument(nodes,node,semtag);
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update Document resource("+nodeid+") - semtag="+semtag);
				updateDocument(nodes,node,semtag);
			}
		});
	}
}

//=================================================
function updateField(nodes,node,type,semtag,text)
//=================================================
{
	var ok = 0;
	for (var i=0; i<nodes.length; i++){
		//-------------------
		var nodeid = $(nodes[i]).attr('id');
		var resource = $("asmResource[xsi_type='Field']",nodes[i]);
		$("text[lang='"+LANG+"']",resource).text(text);
		var data = "<asmResource xsi_type='Field'>" + $(resource).html() + "</asmResource>";
		var strippeddata = data.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
		//-------------------
		$.ajax({
			async : false,
			type : "PUT",
			contentType: "application/xml",
			dataType : "text",
			data : strippeddata,
			url : serverBCK_API+"/resources/resource/" + nodeid,
			success : function(data) {
				ok++;
				$("#batch-log").append("<br>- resource updated ("+nodeid+") - semtag="+semtag);
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update resource("+nodeid+") - semtag="+semtag);
			}
		});
		//-------------------
	}
	return (ok!=0 && ok == nodes.length);
}

//=================================================
function updateCalendar(nodes,node,text,semtag)
//=================================================
{
	if (nodes.length>0) {
		var minViewMode = $(node).attr("minViewMode");
		var format = $(node).attr("format");
		//-------------------
		var nodeid = $(nodes[0]).attr('id');
		var resource = $("asmResource[xsi_type='Calendar']",nodes[0]);
		if (minViewMode!='')
			$("minViewMode",resource).text(minViewMode);
		if (format!='')
			$("format[lang='"+LANG+"']",resource).text(format);
		if (text!='nochange')
			$("text[lang='"+LANG+"']",resource).text(text);
		var data = "<asmResource xsi_type='Calendar'>" + $(resource).html() + "</asmResource>";
		var strippeddata = data.replace(/xmlns=\"http:\/\/www.w3.org\/1999\/xhtml\"/g,"");  // remove xmlns attribute
		//-------------------
		nodes = nodes.slice(1,nodes.length);
		//-------------------
		$.ajax({
			async : false,
			type : "PUT",
			contentType: "application/xml",
			dataType : "text",
			data : strippeddata,
			url : serverBCK_API+"/resources/resource/" + nodeid,
			success : function(data) {
				$("#batch-log").append("<br>- calendar resource updated ("+nodeid+") - semtag="+semtag);
				updateCalendar(nodes,node,text);
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update calendar resource("+nodeid+") - semtag="+semtag);
				updateCalendar(nodes,node,text);
			}
		});
	}
}

//=================================================
function updateProxy(nodes,node,type,semtag)
//=================================================
{
	if (nodes.length>0) {
		var source_select = $("source",node).attr("select");
		var source_idx = source_select.indexOf(".");
		var source_treeref = source_select.substring(0,source_idx);
		var source_semtag = source_select.substring(source_idx+1);
		//------ search sourceid -------------------
		var sourceid = $("node",data).attr('id');
		//------ search targetid -------------------
		var targetid = $(nodes[0]).attr('id');
		nodes = nodes.slice(1,nodes.length);
		$.ajax({
			async : false,
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/nodes?portfoliocode=" + g_trees[treeref].code + "&semtag="+semtag,
			success : function(data) {
				targetid = $("node",data).attr('id');
				var xml = "<asmResource xsi_type='Proxy'>";
				xml += "<code>"+sourceid+"</code>";
				xml += "<value>"+sourceid+"</value>";
				xml += "</asmResource>";
				//----- update target ----------------
				$.ajax({
					async : false,
					type : "PUT",
					contentType: "application/xml",
					dataType : "text",
					data : xml,
					targetid : targetid,
					sourceid : sourceid,
					semtag : semtag,
					url : serverBCK_API+"/resources/resource/" + targetid,
					success : function(data) {
						$("#batch-log").append("<br>- resource updated ("+this.targetid+") - semtag="+this.semantictag + " - srce:"+this.sourceid);
						updateProxyResource(nodes,node,type,semtag);
						//===========================================================
					},
					error : function(data) {
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update resource("+targetid+") - semtag="+semtag);
						updateProxy(nodes,node,type,semtag);
					}
				});
			}
		});
	}
}


//=================================================
function updateDashboard(nodes,node,type,semtag,text)
//=================================================
{
	if (nodes.length>0) {
		var nodeid = $(nodes[0]).attr('id');
		nodes = nodes.slice(1,nodes.length);
		var xml = "<asmResource xsi_type='Dashboard'>";
		for (var lan=0; lan<languages.length;lan++)
			xml += "<text lang='"+languages[lan]+"'>"+text+"</text>";
		xml += "</asmResource>";
		$.ajax({
			async : false,
			type : "PUT",
			contentType: "application/xml",
			dataType : "text",
			data : xml,
			nodeid : nodeid,
			semtag : semtag,
			url : serverBCK_API+"/resources/resource/" + nodeid,
			success : function(data) {
				$("#batch-log").append("<br>- resource Dashboard update("+this.nodeid+") - semtag="+this.semantictag);
				updateDashboard(nodes,node,type,this.semantictag,text);
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in update Dashboard("+nodeid+") - semtag="+semtag);
				updateDashboard(nodes,node,type,this.semantictag,text);
			}
		});
	}
}

//=================================================
function updateNodeResource(nodes,node)
//=================================================
{
	if (nodes.length>0) {
		var nodeid = $(nodes[0]).attr('id');
		nodes = nodes.slice(1,nodes.length);
		var newcode = getTxtvals($("newcode",node));
		var label = getTxtvals($("label",node));
		$.ajax({
			async : false,
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/nodes/node/" + nodeid + "?resources=true",
			nodeid : nodeid,
			success : function(data) {
				var xml = "<asmResource xsi_type='nodeRes'>";
				xml += "<code>"+newcode+"</code>";
				for (var lan=0; lan<languages.length;lan++)
					if (lan==LANGCODE && label!="")
						xml += "<label lang='"+languages[lan]+"'>"+label+"</label>";
					else
						xml += "<label lang='"+languages[lan]+"'>"+$("label[lang='"+languages[lan]+"']",$("asmResource[xsi_type='nodeRes']",data)).text()+"</label>";
				xml += "</asmResource>";
				$.ajax({
					async : false,
					type : "PUT",
					contentType: "application/xml",
					dataType : "text",
					data : xml,
					url : serverBCK_API+"/nodes/node/" + nodeid + "/noderesource",
					success : function(data) {
						$("#batch-log").append("<br>- node resource updated - newcode:"+newcode+" - Label:"+label );
						updateNodeResource(nodes,node);
					},
					error : function(data) {
						$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in  updateNodeResource - nodeid:"+nodeid+" not updated");
						updateNodeResource(nodes,node);
					}
				});
			},
			error : function(data) {
				$("#batch-log").append("<br>- ***<span class='danger'>ERROR</span> in  updateNodeResource - nodeid:"+nodeid+" not found");
				updateNodeResource(nodes,node);
			}
		});
	}
}

//==================================
g_actions['fen-batch-variable'] = function (node,data)
//==================================
{
	var ok = false
	//-----------------------------------
	var text = "";
	var varlabel = $(node).attr("varlabel");
	//-----------------------------------
	var test = $(node).attr("test");
	if (test!=undefined) {
		test = replaceVariable(test);
		if (test.indexOf("'value':")<0)
			test = getTest(test);
		test = replaceBatchVariable(test,node);
	}
	//------------------------------------
	var semtag = $(node).attr("semtag");
	const nodes = $("*:has(>metadata[semantictag*='"+semtag+"'])",data)
	const nodeid = $(nodes[0]).attr('id');
	//---------- node-resource -----------
	//------------------------------------
	const select = $(node).attr("select");
	if (select!=undefined && select.length>0) {
		//---------- node-resource -----------
		if (select=='resource') {
			text = UICom.structure.ui[nodeid].resource.getView("dashboard_"+nodeid,null,null,true);
			
		}
		else if (select=='resource code') {
			text = UICom.structure.ui[nodeid].resource.getCode();
		}
		else if (select=='resource value') {
			text = UICom.structure.ui[nodeid].resource.getValue("dashboard_value_"+nodeid);
			prefix_id += "value_";
		}
		else if (select=='resource label') {
			text = UICom.structure.ui[nodeid].resource.getLabel();
		}
		else if (select=='node label') {
			text = UICom.structure.ui[nodeid].getLabel();
		}
		else if (select=='node code') {
			text = UICom.structure.ui[nodeid].getCode();
		}
		else if (select=='node value') {
			text = UICom.structure.ui[nodeid].getValue();
		}
		else if (select=='resourcelastmodified') {
			text = new Date(parseInt(UICom.structure.ui[nodeid].resource.lastmodified_node.text())).toLocaleString();
		}
		else if (select=='nodelastmodified') {
			text = new Date(parseInt(UICom.structure.ui[nodeid].lastmodified_node.text())).toLocaleString();
		}
		else if (select=='uuid') {
			text = nodeid;
		}
		else if (select=='node context') {
			text = UICom.structure.ui[nodeid].getContext("dashboard_context_"+nodeid);
			prefix_id += "context_";
		}
	}
	//------------------------------
	$("#batch-log").append("<br>- Variable " + varlabel + " = " + text );
	g_variables[varlabel] = text;
}

//=================================================
g_actions['fen-move-node'] = function (node,data)
//=================================================
{
	var ok = false
	//-----------------------------------
	var source_test = $(node).attr("source-test");
	if (source_test!=undefined) {
		source_test = replaceVariable(source_test);
		if (test.indexOf("'value':")<0)
			test = getTest(test);
		source_test = replaceBatchVariable(test,node);
	}
	//------------------------------------
	var source = $(node).attr("source");
	//-----------------------------------
	var target_test = $(node).attr("target-test");
	if (target_test!=undefined) {
		target_test = replaceVariable(target_test);
		if (test.indexOf("'value':")<0)
			test = getTest(test);
		target_test = replaceBatchVariable(test,node);
	}
	//------------------------------------
	var target = $(node).attr("target");
	//------------- source -----------------------
	let source_nodes = $("*:has(>metadata[semantictag*='"+source+"'])",data).addBack("*:has(>metadata[semantictag*='"+source+"'])");
	if (source_test!=undefined)
		source_nodes = eval("$(source_nodes)"+source_test);
	const nodeid = $(source_nodes[0]).attr("id");
	//------------- target -----------------------
	let target_nodes = $("*:has(>metadata[semantictag*='"+target+"'])",data).addBack("*:has(>metadata[semantictag*='"+target+"'])");
	if (target_test!=undefined)
		target_nodes = eval("$(target_nodes)"+target_test);
	const destid = $(target_nodes[0]).attr("id");
	//----------------- move node ------------------------
	$.ajax({
		async:false,
		type : "POST",
		dataType : "text",
		url : serverBCK_API+"/nodes/node/" + nodeid + "/parentof/"+destid,
		success : function(data) {
			$("#batch-log").append("<br>- node moved from -"+source+ " to "+target);
			ok = true
		},
		error : function(jqxhr,textStatus) {
			$("#batch-log").append("<br>- <span class='danger'>ERROR</span> in move from -"+source+ " to "+target);
		}
	});
	if (!ok) g_batch_error.push("");
	return ok;
}
