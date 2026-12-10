/* =======================================================
	Copyright 2018 - ePortfolium - Licensed under the
	Educational Community License, Version 2.0 (the "License"); you may
	not use this file except in compliance with the License. You may
	obtain a copy of the License at

	http://www.osedu.org/licenses/ECL-2.0

	Unless required by applicable law or agreed to in writing,
	software distributed under the License is distributed on an "AS IS"
	BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express
	or implied. See the License for the specific language governing
	permissions and limitations under the License.
   ======================================================= */

var USER = null; // global variable: current user object

var Users_byid = {};
var UsersActive_list = [];
var UsersInactive_list = [];
var UsersLoaded = false;
var UsersWithoutPortfolio_list = [];
var nb_users_page = 30;
/// Check namespace existence
if( UIFactory === undefined )
{
  var UIFactory = {};
}


/// Define our type
//==================================
UIFactory["User"] = function( node )
//==================================
{

	this.id = $(node).attr('id');
	this.node = node;
	this.firstname = $("firstname",node).text();
	this.lastname = $("lastname",node).text();
	this.username = $("username",node).text();
	this.email = $("email",node).text();
	this.phone = $("phone_number",node).text();
	this.password = sessionStorage.getItem('pwd');
//	localStorage.setItem('pwd',"");
	this.username_node = $("username",node);
	this.firstname_node = $("firstname",node);
	this.lastname_node = $("lastname",node);
	this.email_node = $("email",node);
	this.phone_node = $("phone_number",node);
	this.password_node = $("password",node);
	this.designer_node = $("designer",node);
	this.admin_node = $("admin",node);
	this.sharer_node = $("sharer",node);
	this.active_node = $("active",node);
	this.substitute_node = $("substitute",node);
	this.other_node = $("other",node);
	if (this.other_node.length==0) { // for backward compatibility
		var newelement = createXmlElement("other");
		$(node)[0].appendChild(newelement);
		this.other_node = $("other",node);
	}
	this.display = {};
	//-----------------------------------
	this.attributes = {};
	this.attributes["username"] = this.username_node;
	this.attributes["firstname"] = this.firstname_node;
	this.attributes["lastname"] = this.lastname_node;
	this.attributes["email"] = this.email_node;
	this.attributes["phone"] = this.phone_node;
	this.attributes["password"] = this.passwordl_node;
	this.attributes["admin"] = this.admin_node;
	this.attributes["sharer"] = this.sharer_node;
	this.attributes["designer"] = this.designer_node;
	this.attributes["active"] = this.active_node;
	this.attributes["substitute"] = this.substitute_node;
	this.attributes["other"] = this.other_node;
	//-----------------------------------
	// setting flags
	this.admin = this.admin_node.text()=='1';
	this.sharer = this.sharer_node.text()=='1';
	this.admin_original = this.admin_node.text()=='1';
	this.creator = this.designer_node.text()=='1' || this.admin_node.text()=='1';
	this.other = this.other_node.text();
	this.limited = this.other_node.text().indexOf('limited')>-1;
	this.xlimited = this.other_node.text().indexOf('xlimited')>-1;
	//-----------------------------------
};

//--------------------------------------------------------------
//--------------------------------------------------------------
//------------------ DRAG AND DROP -----------------------------
//--------------------------------------------------------------
//--------------------------------------------------------------


//==================================
function dragUser(ev)
//==================================
{
	ev.dataTransfer.setData("id", ev.target.id.substring(ev.target.id.lastIndexOf('_')+1));
	ev.dataTransfer.setData("type", "user");
}

//--------------------------------------------------------------
//--------------------------------------------------------------
//------------------------ LOADERS -----------------------------
//--------------------------------------------------------------
//--------------------------------------------------------------

//==================================
UIFactory.User.loadAll = function() 
//==================================
{
	$.ajax({
		async: false,
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/users",
		success : function(data) {
			UsersLoaded = true;
			UIFactory["User"].parse(data);
		}
	});
}

//==================================
UIFactory["User"].parse = function(data) 
//==================================
{
	Users_byid = {};
	UsersActive_list = [];
	UsersInactive_list = [];
	var items = $("user",data);
	var inactive = active = 0;
	var tableau1 = new Array();
	var tableau2 = new Array();
	for ( var i = 0; i < items.length; i++) {
		var userid = $(items[i]).attr('id');
		Users_byid[userid] = new UIFactory["User"](items[i]);
		var lastname = Users_byid[userid].lastname;
		if (lastname=="")
			lastname = " ";
		var firstname = Users_byid[userid].firstname;
		if ($("active",$(items[i])).text() == "1") {  // active user
			tableau1[active] = [lastname,firstname,userid];
			active++;
		}
		else { // inactive user
			tableau2[inactive] = [lastname,firstname,userid];
			inactive++;
		}
	}
	var newTableau1 = tableau1.sort(sortOn1_2);
	for (var i=0; i<newTableau1.length; i++){
		UsersActive_list[i] = Users_byid[newTableau1[i][2]];
	}
	var newTableau2 = tableau2.sort(sortOn1);
	for (var i=0; i<newTableau2.length; i++){
		UsersInactive_list[i] = Users_byid[newTableau2[i][2]];
	}
};

//==================================
UIFactory.User.loadUserAndDisplay = function(userid,dest,type) 
//==================================
{
	$.ajax({
		async: false,
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/users/user/"+userid,
		success : function(data) {
			UIFactory.User.parse_add(data);
			var html = (Users_byid[userid]==null) ? "":Users_byid[userid].getView(null,type,null);
			$("#"+dest).html(html);
		}
	});
}

//==================================
UIFactory.User.load = function(userid,type) 
//==================================
{
	$.ajax({
		async: false,
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/users/user/"+userid,
		success : function(data) {
			UIFactory.User.parse_add(data);
		}
	});
}

//==================================
UIFactory.User.getid_bylogin = function(login,type) 
//==================================
{
	let result = "";
	$.ajax({
		async: false,
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/users?username="+login,
		success : function(data) {
			const  users = $("user",data);
			for (let i=0;i<users.length;i++){
				if ($("username",users[i]).text()==login)
					result = $(users[i]).attr("id");
			}
		}
	});
	return result;
}

//==================================
UIFactory["User"].parse_add = function(data) 
//==================================
{
	var tableau1 = new Array();
	var tableau2 = new Array();
	for ( var i = 0; i < UsersActive_list.length; i++) {
		if (UsersActive_list[i]!=null)
			tableau1[tableau1.length] = [UsersActive_list[i].lastname,UsersActive_list[i].firstname,UsersActive_list[i].id];
	}	
	for ( var i = 0; i < UsersInactive_list.length; i++) {
		if (UsersInactive_list[i]!=null)
			tableau2[tableau2.length] = [UsersInactive_list[i].lastname,UsersInactive_list[i].firstname,UsersInactive_list[i].id];
	}	
	UsersActive_list = [];
	var user = $(":root",data);
	var userid = $(user).attr('id');
	Users_byid[userid] = new UIFactory["User"](user);
	var lastname = Users_byid[userid].lastname;
	if (lastname=="")
		lastname = " ";
	var firstname = Users_byid[userid].firstname;
	if ($("active",$(user)).text() == "1") {  // active user
		tableau1[tableau1.length] = [lastname,firstname,userid];
	}
	else { // inactive user
		tableau2[tableau2.length] = [lastname,firstname,userid];
	}
	var newTableau1 = tableau1.sort(sortOn1_2);
	for (var i=0; i<newTableau1.length; i++){
		UsersActive_list[i] = Users_byid[newTableau1[i][2]];
	}
	var newTableau2 = tableau2.sort(sortOn1);
	for (var i=0; i<newTableau2.length; i++){
		UsersInactive_list[i] = Users_byid[newTableau2[i][2]];
	}
};

//--------------------------------------------------------------
//--------------------------------------------------------------
//------------------------ DISPLAY -----------------------------
//--------------------------------------------------------------
//--------------------------------------------------------------


//==================================
UIFactory["User"].displayInactive = function(dest,type,lang)
//==================================
{
//	$("#"+dest).append("<h3>"+karutaStr[LANG]["inactive_users"]+"</h3>");
	$("#"+type+"-rightside-content1").hide();
	$("#"+type+"-rightside-content2").show();
	$("#"+type+"-rightside-content3").hide();
	$("#"+type+"-rightside-users-content1").html("");
	$("#"+type+"-rightside-users-content2").html("");
	$("#"+type+"-rightside-users-content3").html("");
	$("#"+type+"-rightside-header1").hide();
	$("#"+type+"-rightside-header2").show();
	$("#"+type+"-rightside-header3").hide();
	$("#"+type+"-rightside-navbar-pages-bottom").hide();
	for ( var i = 0; i < UsersInactive_list.length; i++) {
		$("#"+dest).append(UsersInactive_list[i].getView(dest,type,lang));
	}
};

//==================================
UIFactory["User"].displayActive = function(dest,type,index,nbindex)
//==================================
{
	nb_users_page = g_configVar['maxuserlist'];
	if (index==null)
		index = localStorage.getItem('currentUsersIndex')!=undefined ? localStorage.getItem('currentUsersIndex') : 0;
	if (nbindex==null)
		nbindex = 1;
	localStorage.setItem('currentUsersIndex',index);
	$("#"+type+"-rightside-content1").show();
	$("#"+type+"-rightside-content2").hide();
	$("#"+type+"-rightside-content3").hide();
	$("#"+type+"-rightside-content4").hide();
	$("#"+type+"-rightside-users-content1").html("");
	$("#"+type+"-rightside-users-content2").html("");
	$("#"+type+"-rightside-users-content3").html("");
	$("#"+type+"-rightside-users-content4").html("");
	$("#"+type+"-rightside-header1").show();
	$("#"+type+"-rightside-header2").hide();
	$("#"+type+"-rightside-header3").hide();
	$("#"+type+"-rightside-header4").hide();
	if (!UsersLoaded)
		$.ajax({
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/users",
			dest : dest,
			xtype : type,
			index : index,
			success : function(data) {
				UsersLoaded = true;
				UIFactory.User.parse(data);
				nbindex = Math.ceil((UsersActive_list.length)/nb_users_page);
				if (nbindex<2)
					$("#"+type+"-rightside-navbar-pages-bottom").hide();
				else
					$("#"+type+"-rightside-navbar-pages-bottom").show();
				if (index>=nbindex)
					index = 0;
				UIFactory.User.displayActiveIndexed(this.dest,this.xtype,this.index,nbindex);
			}
		});
	else {
		nbindex = Math.ceil((UsersActive_list.length)/nb_users_page);
		if (index>=nbindex)
			index = 0;
		UIFactory.User.displayActiveIndexed(dest,type,index,nbindex);
	}
	sortTable('users-table');
};

//==================================
UIFactory["User"].displayTemporary = function(dest,type)
//==================================
{
	$("#user-rightside-navbar-pages-bottom").hide();
	$("#"+type+"-rightside-content1").hide();
	$("#"+type+"-rightside-content2").hide();
	$("#"+type+"-rightside-content3").show();
	$("#"+type+"-rightside-content4").hide();
	$("#"+type+"-rightside-users-content1").html("");
	$("#"+type+"-rightside-users-content2").html("");
	$("#"+type+"-rightside-users-content3").html("");
	$("#"+type+"-rightside-users-content4").html("");
	$("#"+type+"-rightside-header1").hide();
	$("#"+type+"-rightside-header2").hide();
	$("#"+type+"-rightside-header3").show();
	$("#"+type+"-rightside-header4").hide();
	if (!UsersLoaded)
		$.ajax({
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/users",
			dest : dest,
			xtype : type,
			success : function(data) {
				UsersLoaded = true;
				UIFactory.User.parse(data);
				UIFactory.User.displayTemporaryUsers(this.dest,this.xtype);
			}
		});
	else {
		UIFactory.User.displayTemporaryUsers(dest,type);
	}
	sortTable('users-table');
};

//==================================
UIFactory["User"].displayEmpty = function(dest,type)
//==================================
{
	$("#user-rightside-navbar-pages-bottom").hide();
	$("#"+type+"-rightside-content1").hide();
	$("#"+type+"-rightside-content2").hide();
	$("#"+type+"-rightside-content3").hide();
	$("#"+type+"-rightside-content4").show();
	$("#"+type+"-rightside-users-content1").html("");
	$("#"+type+"-rightside-users-content2").html("");
	$("#"+type+"-rightside-users-content3").html("");
	$("#"+type+"-rightside-users-content4").html("");
	$("#"+type+"-rightside-header1").hide();
	$("#"+type+"-rightside-header2").hide();
	$("#"+type+"-rightside-header3").hide();
	$("#"+type+"-rightside-header4").show();
	if (!UsersLoaded)
		$.ajax({
			type : "GET",
			dataType : "xml",
			url : serverBCK_API+"/users",
			dest : dest,
			xtype : type,
			success : function(data) {
				UsersLoaded = true;
				UIFactory.User.parse(data);
				UIFactory.User.displayEmptyUsers(this.dest,this.xtype);
			}
		});
	else {
		UIFactory.User.displayEmptyUsers(dest,type);
	}
	sortTable('users-table');
};

//==================================
UIFactory["User"].displayPagesNavbar = function (dest,type,index,nb_index)
//==================================
{
	var html = "";
	for (var i=1;i<=nb_index;i++) {
		html += "<span class='badge";
		if (i==index*1+1)
			html += " active";
		html += "' onclick=\"UIFactory.User.displayActive('"+dest+"','"+type+"','"+(i-1)+"')\">"+i+"</span>";
	}
//	$("#"+type+"-rightside-navbar-pages-top").html(html);
	$("#"+type+"-rightside-navbar-pages-bottom").html(html);
}

//==================================
UIFactory["User"].displayActiveIndexed = function(dest,type,index,nb_index)
//==================================
{
	var html = "";
	$("#"+dest).html("");
	var first = index * nb_users_page;
	var last = ((index*1+1) * nb_users_page);
	if (last>UsersActive_list.length)
		last = UsersActive_list.length;
	for (var i=first; i<last;i++){
		var item = UsersActive_list[i];
		if (item.username.split('-').length<=4 && item.username.indexOf('#')<=10)
			html += item.getView(dest,type);
		html += "</div>";
	}
	$("#"+dest).html($(html));
	UIFactory.User.displayPagesNavbar(dest,type,index,nb_index);
}

//==================================
UIFactory["User"].displayTemporaryUsers = function(dest,type)
//==================================
{
	var html = "";
	$("#"+dest).html("");
	var first = 0;
	var last = UsersActive_list.length;
	for (var i=first; i<last;i++){
		var user = UsersActive_list[i];
		if (user.username.split('-').length>4 || user.username.indexOf('#')>10)
			html += user.getView(dest,type);
		html += "</div>";
	}
	$("#"+dest).html($(html));
}

//==================================
UIFactory["User"].getListEmptyUsers = function() 
//==================================
{
	UsersWithoutPortfolio_list = [];
	for (var i=0; i<UsersActive_list.length; i++) {
		if(UsersActive_list[i].id>3)
			$.ajax({
				async : false,
				type : "GET",
				dataType : "xml",
				url : serverBCK_API+"/portfolios?active=1&userid="+UsersActive_list[i].id,
				userid : userid,
				success : function(data) {
					var nb_portfolios = parseInt($('portfolios',data).attr('count'));
					if (nb_portfolios==0){
						UsersWithoutPortfolio_list[UsersWithoutPortfolio_list.length] = UsersActive_list[i];
					}
				},
				error : function(jqxhr,textStatus) {
					alertHTML("Server Error GET getListUserWithoutPortfolio: "+textStatus);
				}
			});
	}
}

//==================================
UIFactory["User"].displayEmptyUsers = function(dest,type,lang)
//==================================
{
	UIFactory.User.getListEmptyUsers()
//	$("#"+dest).html("<div><button class='btn btn-xs' onclick=\"confirmDelEmptyUsers()\">"+ karutaStr[LANG]["delete-empty-users"] + "</button></div><table id='table_empty_users' class='tablesorter'><thead><th style='padding-left:20px;'>"+karutaStr[LANG]["username"]+"</th><th></th></thead><tbody id='empty_users'></tbody></table>");
	for ( var i = 0; i < UsersWithoutPortfolio_list.length; i++) {
		var itemid = dest+"_"+UsersWithoutPortfolio_list[i].id;
		$("#"+dest).append($("<tr class='item' id='"+itemid+"'></tr>"));
		$("#"+itemid).html(UsersWithoutPortfolio_list[i].getView(dest,"empty",lang));
	}
	$(function () {
		$('input[name=checkalluserempty]').click(function () {
	        if ($(this).is(":checked")) {
	    		$("input[name=empty-user").prop('checked',true);		
	        } else {
	    		$("input[name=empty-user").prop('checked',false);		
	        }
	    });
	});
};

//==================================
UIFactory["User"].prototype.getEmail = function()
//==================================
{
	return this.email_node.text();
}

//==================================
UIFactory["User"].prototype.getPhone = function()
//==================================
{
	return this.phone_node.text();
}

//==================================
UIFactory["User"].prototype.getSelector = function(attr,value,name,checked,disabled)
//==================================
{
	var userid = this.id;
	var firstname = this.firstname_node.text();
	var lastname = this.lastname_node.text();
	var username = this.username_node.text();
	var html = "<input type='checkbox' name='"+name+"' username='"+username+"' value='"+userid+"'";
	if (attr!=null && value!=null)
		html += " "+attr+"='"+value+"'";
	if (disabled)
		html+= " disabled='disabled' ";			
	html += "> "+firstname+" "+lastname+" ("+username+") </input>";
	return html;
};

//==================================
UIFactory["User"].prototype.getRadio = function(attr,value,name,checked,disabled)
//==================================
{
	var userid = this.id;
	var firstname = this.firstname_node.text();
	var lastname = this.lastname_node.text();
	var username = this.username_node.text();
	var html = "<input type='radio' name='"+name+"' username='"+username+"' value='"+userid+"'";
	if (attr!=null && value!=null)
		html += " "+attr+"='"+value+"'";
//	if ((userid==1)||disabled)
//		html+= " disabled='disabled' ";			
	if (checked)
		html += " checked='true' ";
	html += "> "+firstname+" "+lastname+" ("+username+") </input>";
	return html;
};


//==================================
UIFactory["User"].prototype.getView = function(dest,type,lang,gid)
//==================================
{
	if (dest!=null) {
		this.display[dest]=true;
	}
	if (lang==null)
		lang = LANG;
	if (type==null)
		type = 'list';
	var html = "";
	//--------------------------------------------------------------------------------------------
	if (type=='user') {
		html += "<tr class='user-row sort-tr'>"
		html += "<td class='id'>"+this.id+"</td>";
		html += "<td class='firstname'>"+this.firstname_node.text()+"</td>";
		html += "<td class='lastname'>"+this.lastname_node.text()+"</td>";
		html += "<td class='creator'>"+this.designer_node.text()+"/"+this.admin_node.text()+"/"+this.substitute_node.text()+"/"+this.sharer_node.text()+"</td>";
		html += "<td class='username'>("+this.username_node.text()+")</td>";
		//------------ buttons ---------------
		html += "<td class='user-buttons'>";
		if (USER.admin){
			html += this.getAdminUserMenu('list',gid);
		}
		html += "</td>";
		//------------------------------------
		html += "</tr>";
	}
	//--------------------------------------------------------------------------------------------
	if (type=='userX') {
		html = "<div class='row user-row'>"
		html = "<div class='col-2 firstname'>"+this.firstname_node.text()+"</div>";
		html += "<div class='col-2 lastname'>"+this.lastname_node.text()+"</div>";
		html += "<div class='col-2 creator'>"+this.designer_node.text()+"/"+this.admin_node.text()+"/"+this.substitute_node.text()+"/"+this.sharer_node.text()+"</div>";
		html += "<div class='col-2 username'>("+this.username_node.text()+")</div>";
		//------------ buttons ---------------
		html += "<div class='col-2 user-buttons'>";
		if (USER.admin){
			html += this.getAdminUserMenu('list',gid);
		}
		html += "</div>";
		html += "</div>";
	}
	//--------------------------------------------------------------------------------------------
	if (type=='usergroup') {
		html += "	<div class='usergroup-user-label' >"+this.firstname_node.text()+" "+this.lastname_node.text()+" ("+this.username_node.text()+") <span class='fas fa-trash' onclick=\"UIFactory.UsersGroup.confirmRemove('"+gid+"','"+this.id+"')\"></span></div>";
	}
	//--------------------------------------------------------------------------------------------
	if (type=='usergroup-user') {
		html += "<div class='row user-row' id='usergroup-user_"+this.id+"' draggable='true' ondragstart='dragUser(event)'>";
		html += "	<div class='usergroup-user-label' ><!--input type='checkbox' name='usergroup-user' id='empty"+this.id+"'-->&nbsp;"+this.firstname_node.text()+" "+this.lastname_node.text()+" ("+this.username_node.text()+")</div>";
		html += "</div>";
	}
	//--------------------------------------------------------------------------------------------
	if (type=='list0') {
		html = "<td style='padding-left:4px;padding-right:4px'>"+this.firstname_node.text() + "</td><td style='padding-left:4px;padding-right:4px'>" + this.lastname_node.text()+ "</td><td style='padding-left:4px;padding-right:4px'> (" + this.username_node.text() + ")</td>";
		if (USER.admin){
			html += "<td><div class='btn-group'>";
			if (gid==null) {
				html += " <button class='btn ' onclick=\"UIFactory.User.edit('"+this.id+"')\" data-title='"+karutaStr[LANG]["button-edit"]+"' relx='tooltip'>";
				html += "<span class='fas fa-pencil-alt' aria-hidden='true'></span>";
				html += "</button>";
				if (this.username_node.text()!='root' && this.username_node.text()!='public' && this.username_node.text()!='sys_public') {
					html += "<button class='btn ' onclick=\"UIFactory.User.confirmRemove('"+this.id+"')\" data-title='"+karutaStr[LANG]["button-delete"]+"' relx='tooltip'>";
					html += "<i class='fa fa-trash-alt'></i>";
					html += "</button>";
				} else {
					html += "<button class='btn ' disabled='true'>";
					html += "<i class='fa fa-trash-alt'></i>";
					html += "</button>";
				}
			} else {
				html += "<button class='btn ' onclick=\"UIFactory.UsersGroup.confirmRemove('"+gid+"','"+this.id+"')\" data-title='"+karutaStr[LANG]["button-delete"]+"' relx='tooltip'>";
				html += "<span class='fas fa-trash-alt'></span>";
				html += "</button>";				
			}
			//----------------------------------
			html += "<button class='btn ' onclick=\"UIFactory.UsersGroup.displayGroupsByUser('"+this.id+"',true)\"";
			if (this.username_node.text()!='root' && this.username_node.text()!='public') {
				html += ">";
			} else {
				html += " disabled='true'>";
			}
			html += "<i class='fa fa-users fa-lg' ></i>";
			html += "</button>";
			//----------------------------------
			if (this.username_node.text()!='root') {
				html += "<button class='btn ' onclick=\"UIFactory.Portfolio.displayUserPortfolios('"+this.id+"','"+this.firstname+"','"+this.lastname+"',false,true)\">";
				html += "<i class='fa fa-file' ></i>";
				html += "</button>";
			}
			//----------------------------------
			html += "</div></td>";
		}
	}
	//--------------------------------------------------------------------------------------------
	if (type=='list1') {
		html = "<div class='col-3 firstname'>"+this.firstname_node.text()+"</div>";
		html += "<div class='col-3 lastname'>"+this.lastname_node.text()+"</div>";
		html += "<div class='col-3 username'>("+this.username_node.text()+")</div>";
		//------------ buttons ---------------
		html += "<div class='col-2 user-buttons'>";
		if (USER.admin){
			html += this.getAdminUserMenu(gid);
		}
		html += "</div>";
	}
	//--------------------------------------------------------------------------------------------
	if (type=='list3') {
		html = "<div class='col-5 firstname'>"+this.firstname_node.text()+"</div>";
		html += "<div class='col-5 lastname'>"+this.lastname_node.text()+"</div>";
		//------------ buttons ---------------
		html += "<div class='col-1 user-buttons'>";
		if (USER.admin){
			html += this.getAdminUserMenu('list3');
		}
		html += "</div>";
	}
	if (type=='firstname-lastname') {
		html = this.firstname_node.text() + " " + this.lastname_node.text();
	}
	if (type=='(firstname-lastname)') {
		html = "(" + this.firstname_node.text();
		if (this.lastname_node.text()!="")
			html += " " + this.lastname_node.text();
		html += ")";
	}
	if (type=='firstname-lastname-username') {
		html = this.firstname_node.text() + " " + this.lastname_node.text()+ " (" + this.username_node.text()+")";
	}
	if (type=='email') {
		html = this.email_node.text();
	}
	if (type=='phone') {
		html = this.phone_node.text();
	}
	if (type=='temporary' && USER.admin) {
		html = "<td style='padding-left:4px;padding-right:4px'>"+this.username_node.text() +"</td>";
		html += "<td><div class='btn-group'>";
		html += "<button class='btn ' onclick=\"UIFactory['User'].confirmRemove('"+this.id+"')\" data-title='"+karutaStr[LANG]["button-delete"]+"' relx='tooltip'>";
		html += "<i class='fa fa-trash-o'></i>";
		html += "</button>";
		html += "</div></td>";
	}
	if (type=='empty' && USER.admin) {
		html += "<td class='firstname'><input type='checkbox' name='empty-user' id='empty"+this.id+"'>&nbsp;"+this.firstname_node.text()+"</td>";
		html += "<td class='lastname'>"+this.lastname_node.text()+"</td>";
		html += "<td class='creator'>"+this.designer_node.text()+"/"+this.admin_node.text()+"/"+this.substitute_node.text()+"/"+this.sharer_node.text()+"</td>";
		html += "<td class='username'>("+this.username_node.text()+")</td>";
		html += "<td><div class='btn-group'>";
		html += "<button class='btn btn-xs' onclick=\"UIFactory['User'].confirmRemove('"+this.id+"')\" data-title='"+karutaStr[LANG]["button-delete"]+"' relx='tooltip'>";
		html += "<i class='fas fa-trash'></i>";
		html += "</button>";
		html += "</div></td>";
	}
	return html;
};

//--------------------------------------------------------------
//--------------------------------------------------------------
//------------------------ SEARCH  -----------------------------
//--------------------------------------------------------------
//--------------------------------------------------------------

//==============================
UIFactory["User"].displaySearch = function (dest,trash,type)
//==============================
{
	var html = "";
	html += "<div class='input-group'>";
	html += "	<div class='input-group-prepend'>";
	html += "		<button id='"+type+"-search-choice' search-type='username' type='button' class='btn dropdown-toggle' data-toggle='dropdown' aria-haspopup='true' aria-expanded='false'><span id='"+type+"-search-input-label'>"+karutaStr[LANG]['username-label']+"</span> <span class='caret'></span></button>";
	html += "		<div class='dropdown-menu'>";
	html += "			<a href='#' class='dropdown-item' onclick=\"$('#"+type+"-search-choice').attr('search-type','username');$('#"+type+"-search-input-label').html('"+karutaStr[LANG]['username-label']+"');$('#search-user-input').attr('placeholder','"+karutaStr[LANG]['search-username-label']+"')\">"+karutaStr[LANG]['username-label']+"</a>";
	html += "			<a href='#' class='dropdown-item' onclick=\"$('#"+type+"-search-choice').attr('search-type','firstname');$('#"+type+"-search-input-label').html('"+karutaStr[LANG]['firstname-label']+"');$('#search-user-input').attr('placeholder','"+karutaStr[LANG]['search-firstname-label']+"')\">"+karutaStr[LANG]['firstname-label']+"</a>";
	html += "			<a href='#' class='dropdown-item' onclick=\"$('#"+type+"-search-choice').attr('search-type','lastname');$('#"+type+"-search-input-label').html('"+karutaStr[LANG]['lastname-label']+"');$('#search-user-input').attr('placeholder','"+karutaStr[LANG]['search-lastname-label']+"')\">"+karutaStr[LANG]['lastname-label']+"</a>";
	html += "		</div>";
	html += "	</div><!-- /input-group-prepend -->";
	html += "	<input type='text' id='"+type+"-search-user-input' class='form-control' value='' placeholder='"+karutaStr[LANG]['search-username-label']+"'>";
	html += "	<div class='input-group-append'>";
	html += "		<button type='button' onclick=\"UIFactory.User.search('"+type+"')\" class='btn'><i class='fas fa-search'></i></button>";
	if (trash)
		html += "		<button type='button' disabled='true' onclick=\"UIFactory.User.confirmRemoveUsers()\" class='btn'><i class='fas fa-trash'></i></button>";
	html += "	</div><!-- /input-group-append -->";
	html += "</div><!-- /input-group -->";
	$("#"+dest).html(html);
	$("#"+type+"-search-user-input").keypress(function(f) {
		var code= (f.keyCode ? f.keyCode : f.which);
		if (code == 13)
			UIFactory.User.search(type);
	});
}

//==================================
UIFactory["User"].search = function(type)
//==================================
{
	var value = $("#"+type+"-search-user-input").val();
	var search_type = $("#"+type+"-search-choice").attr('search-type');
	UIFactory.User.displaySearched(value,search_type,type);
}

//==============================
UIFactory["User"].displaySearched = function (value,search_type,type)
//==============================
{
	var html = "";
	$.ajax({
		type : "GET",
		dataType : "xml",
		url : serverBCK_API+"/users?"+search_type+"="+value,
		success : function(data) {
			UIFactory.User.parse_search(data);
			if (type=='sharing-user'){
				$("#"+type+"-rightside-users-content1").html("");
				for (var i=0; i<searched_active_users_list.length;i++){
					$("#"+type+"-rightside-users-content1").append(searched_active_users_list[i].getSelector(null,null,'select_users'));
					$("#"+type+"-rightside-users-content1").append("<br>");
				}				
			} else if (type=='select-owner'){
				$("#"+type+"-rightside-users-content1").html("");
				for (var i=0; i<searched_active_users_list.length;i++){
					$("#"+type+"-rightside-users-content1").append(searched_active_users_list[i].getRadio(null,null,'select_users'));
					$("#"+type+"-rightside-users-content1").append("<br>");
				}				
			} else {
				$("#"+type+"-rightside-content1").show();
				$("#"+type+"-rightside-content2").show();
				$("#"+type+"-rightside-content3").hide();
				$("#"+type+"-rightside-content4").hide();
				$("#"+type+"-rightside-header1").show();
				$("#"+type+"-rightside-header2").show();
				$("#"+type+"-rightside-header3").hide();
				$("#"+type+"-rightside-header4").hide();
				$("#"+type+"-rightside-users-content1").html("");
				$("#"+type+"-rightside-users-content2").html("");
				for (var i=0; i<searched_active_users_list.length;i++){
					$("#"+type+"-rightside-users-content1").append(searched_active_users_list[i].getView(type+"-rightside-users-content1",type));
				}
				for (var i=0; i<searched_inactive_users_list.length;i++){
					$("#"+type+"-rightside-users-content2").append(searched_inactive_users_list[i].getView(type+"-rightside-users-content2",type));
				}
			}
		}
	});
}

//==================================
UIFactory["User"].parse_search = function(data) 
//==================================
{
	searched_active_users_list = [];
	searched_inactive_users_list = [];
	var items = $("user",data);
	var inactive = active = 0;
	var tableau1 = new Array();
	var tableau2 = new Array();
	for ( var i = 0; i < items.length; i++) {
		var userid = $(items[i]).attr('id');
		Users_byid[userid] = new UIFactory["User"](items[i]);
		var lastname = Users_byid[userid].lastname;
		if (lastname=="")
			lastname = " ";
		var firstname = Users_byid[userid].firstname;
		if ($("active",$(items[i])).text() == "1") {  // active user
			tableau1[active] = [lastname,firstname,userid];
			active++;
		}
		else { // inactive user
			tableau2[inactive] = [lastname,firstname,userid];
			inactive++;
		}
	}
	var newTableau1 = tableau1.sort(sortOn1_2);
	for (var i=0; i<newTableau1.length; i++){
		searched_active_users_list[i] = Users_byid[newTableau1[i][2]];
	}
	var newTableau2 = tableau2.sort(sortOn1);
	for (var i=0; i<newTableau2.length; i++){
		searched_inactive_users_list[i] = Users_byid[newTableau2[i][2]];
	}
};

//--------------------------------------------------------------
//--------------------------------------------------------------
//------------------------ UPDATE  -----------------------------
//--------------------------------------------------------------
//--------------------------------------------------------------


//==================================
UIFactory["User"].update = function(userid,attribute,value)
//==================================
{
	if (attribute=='phone')
		value = "+1" + value.replaceAll("-","").replace(/\s+/g, "");
	Users_byid[userid].attributes[attribute].text(value); // update attribute value
	var node = Users_byid[userid].node;
	var data = xml2string(node);
	var url = serverBCK_API+"/users/user/" + userid;
	$.ajax({
		type : "PUT",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		data : data,
		success : function(data) {
//			alertHTML(karutaStr[LANG]['saved']);
			fill_list_users();
		}
	});

};


//==================================================
UIFactory["User"].getAttributeEditor = function(userid,attribute,value)
//==================================================
{
	var html = "";
	html += "<div class='form-group row'>";
	html += "  <label class='col-3 control-label'>"+karutaStr[LANG][attribute]+"</label>";
	html += "  <div class='col-9'><input class='form-control'";
	html += " type='text'";
	html += " onchange=\"javascript:UIFactory.User.update('"+userid+"','"+attribute+"',this.value)\" value=\""+value+"\" ></div>";
	html += "</div>";
	return html;
};

//==================================================
UIFactory["User"].getAttributeCheckEditor = function(userid,attribute,value)
//==================================================
{
	var html = "";
	html += "<div class='form-group row'>";
	html += "  <label class='col-3 control-label'>"+karutaStr[LANG][attribute]+"</label>";
	html += "  <div class='col-9'><input";
	html += " type='checkbox'";
	if (value=='1')
		html += " checked='true' ";
	html += " onchange=\"javascript:UIFactory['User'].update('"+userid+"','"+attribute+"',this.value)\" value='1' ></div>";
	html += "</div>";
	return html;
};

//==================================================
UIFactory["User"].getAttributeRadioEditor = function(userid,attribute,value)
//==================================================
{
	var html = "";
	html += "<div class='form-group row'>";
	html += "	<label class='col-3 control-label'>"+karutaStr[LANG][attribute]+"</label>";
	html += "	<div class='col-9'>";
	html += "		<input type='radio' name='"+attribute+"'";
	if (value=='1')
		html += " checked='true' ";
	html += "			onchange=\"javascript:UIFactory['User'].update('"+userid+"','"+attribute+"',this.value)\" value='1' /> oui ";
	html += "		<input type='radio' name='"+attribute+"'";
	if (value=='0')
		html += " checked='true' ";
	html += "			onchange=\"javascript:UIFactory['User'].update('"+userid+"','"+attribute+"',this.value)\" value='0' /> non ";
	html += "	</div>";
	html += "</div>";
	return html;
};


//==================================
UIFactory["User"].prototype.getEditor = function(type,lang)
//==================================
{
	var html = "";
	html += "<form id='metadata' class='form-horizontal'>";
	html += UIFactory["User"].getAttributeEditor(this.id,"lastname",this.lastname_node.text());
	html += UIFactory["User"].getAttributeEditor(this.id,"firstname",this.firstname_node.text());
	html += UIFactory["User"].getAttributeEditor(this.id,"email",this.email_node.text());
	if (g_login_code == 'sms') {
		html += UIFactory["User"].getAttributeEditor(this.id,"phone",this.phone_node.text());
		const js3 = "UIFactory.User.confirmUserPhoneNumber()";
		html += "<div class='form-group row'>";
		html += "  <label class='col-3 control-label'>"+karutaStr[LANG]['confirm-number']+"</label>";
		html += "  <div class='col-5'><input class='form-control' id='user_confirm-number' type='text'></div>";
		html += "  <div class='col-4'><button class='btn' onclick=\""+js3+";\">"+karutaStr[LANG]['button-send']+"</button></div>";
		html += "</div>";
	}
	html +="<hr/>";
	html += UIFactory["User"].getAttributeEditor(this.id,"username",this.username_node.text());
	if (this.id>3){
		html += "<div class='form-group row'>";
		html += "  <label class='col-3 control-label'>"+karutaStr[LANG]['new_password']+"</label>";
		html += "  <div class='col-9'>";
		html += "    <input class='form-control passwordbyroot' onkeypress=\"this.style.color='transparent'\" type='text' autocomplete='off' value='' onchange=\"javascript:UIFactory['User'].setPassword('"+this.id+"',this.value)\" >";
		html += "  </div>";
		html += "</div>";
	}
	html +="<hr/>";
	if (this.id>3){
		html += UIFactory["User"].getAttributeRadioEditor(this.id,"designer",this.designer_node.text());
		html += UIFactory["User"].getAttributeRadioEditor(this.id,"admin",this.admin_node.text());
		html += UIFactory["User"].getAttributeRadioEditor(this.id,"sharer",this.sharer_node.text());
		html += UIFactory["User"].getAttributeEditor(this.id,"other",this.other_node.text());
	}
	if (this.id<2 || this.id>3){
		html += UIFactory["User"].getAttributeRadioEditor(this.id,"substitute",this.substitute_node.text());
	}
	if (this.id>3){
		html += UIFactory["User"].getAttributeRadioEditor(this.id,"active",this.active_node.text());
	}
	html += "</form>";
	return html;
};

//==================================================
UIFactory["User"].getAttributeCreator = function(attribute,value,pwd)
//==================================================
{
	var html = "";
	html += "<div class='form-group row'>";
	html += "  <label class='col-3 control-label'>"+karutaStr[LANG][attribute]+"</label>";
	html += "  <div class='col-9'><input class='form-control' id='user_"+attribute+"'";
	if (pwd!=null && pwd)
		html += " type='password'";
	else
		html += " type='text'";
	html += " value=\""+value+"\" ></div>";
	html += "</div>";
	return html;
};

//==================================================
UIFactory["User"].getAttributeRadioCreator = function(attribute,value)
//==================================================
{
	var html = "";
	html += "<div class='form-group row'>";
	html += "	<label class='col-3 control-label'>"+karutaStr[LANG][attribute]+"</label>";
	html += "	<div class='col-9'>";
	html += "		<input type='radio' name='user_"+attribute+"'";
	if (value=='1')
		html += " checked='true' ";
	html += "	 value='1' /> oui ";
	html += "		<input type='radio' name='user_"+attribute+"'";
	if (value=='0')
		html += " checked='true' ";
	html += "	 value='0' /> non ";
	html += "	</div>";
	html += "</div>";
	return html;
};

//==================================
UIFactory["User"].callCreate = function()
//==================================
{
	var js1 = "javascript:$('#edit-window').modal('hide')";
	var js2 = "javascript:UIFactory['User'].create()";
	var footer = "<button class='btn' onclick=\""+js2+";\">"+karutaStr[LANG]['Create']+"</button><button class='btn' onclick=\""+js1+";\">"+karutaStr[LANG]['Cancel']+"</button>";
	$("#edit-window-footer").html(footer);
	$("#edit-window-title").html(karutaStr[LANG]['create_user']);
	$("#edit-window-type").html("");
	var html = "";
	html += "<form id='metadata' class='form-horizontal'>";
	html += UIFactory["User"].getAttributeCreator("lastname","");
	html += UIFactory["User"].getAttributeCreator("firstname","");
	html += UIFactory["User"].getAttributeCreator("email","");
	html += UIFactory["User"].getAttributeCreator("phone","");
	html +="<hr/>";
	html += UIFactory["User"].getAttributeCreator("username","");
	html += UIFactory["User"].getAttributeCreator("password","",true);
	html +="<hr/>";
	html += UIFactory["User"].getAttributeRadioCreator("designer","0");
	html += UIFactory["User"].getAttributeRadioCreator("admin","0");
	html += UIFactory["User"].getAttributeRadioCreator("sharer","0");
	html += UIFactory["User"].getAttributeCreator("other","");
	html += UIFactory["User"].getAttributeRadioCreator("substitute","0");
	html += UIFactory["User"].getAttributeRadioCreator("active","1");
	html += "</form>";
	$("#edit-window-body").html(html);
	//--------------------------
	$('#edit-window').modal('show');
};


//==================================
UIFactory["User"].edit = function(userid)
//==================================
{
	var js1 = "javascript:$('#edit-window').modal('hide')";
	var footer = "<button class='btn' onclick=\""+js1+";\">"+karutaStr[LANG]['Close']+"</button>";
	$("#edit-window-footer").html(footer);
	$("#edit-window-title").html(karutaStr[LANG]['user']);
	$("#edit-window-type").html("");
	var html = "";
	$("#edit-window-body").html(html);
	//--------------------------
	html = Users_byid[userid].getEditor();
	$("#edit-window-body").append(html);
	//--------------------------
	$('#edit-window').modal('show');
};



//==================================
UIFactory["User"].confirmRemove = function(userid,from_page) 
//==================================
{
	var js_remove = "UIFactory.User.remove('"+userid+"')";
	if (from_page!=null)
		js_remove = "UIFactory.User.remove('"+userid+"','"+from_page+"')";	
	document.getElementById('delete-window-body').innerHTML = karutaStr[LANG]["confirm-delete"] + " " + Users_byid[userid].firstname + " " + Users_byid[userid].lastname + " ("+ Users_byid[userid].username + ")";
	var buttons = "<button class='btn' onclick=\"javascript:$('#delete-window').modal('hide');\">" + karutaStr[LANG]["Cancel"] + "</button>";
	buttons += "<button class='btn btn-danger' onclick=\"javascript:"+js_remove+";$('#delete-window').modal('hide');\">" + karutaStr[LANG]["button-delete"] + "</button>";
	document.getElementById('delete-window-footer').innerHTML = buttons;
	$('#delete-window').modal('show');
};

//==================================
UIFactory["User"].confirmRemoveUsers = function(from_page) 
//==================================
{
	var js_remove = "UIFactory.User.removeUsers('"+from_page+"')";
	document.getElementById('delete-window-body').innerHTML = karutaStr[LANG]["confirm-delete"];
	var buttons = "<button class='btn' onclick=\"javascript:$('#delete-window').modal('hide');\">" + karutaStr[LANG]["Cancel"] + "</button>";
	buttons += "<button class='btn btn-danger' onclick=\"javascript:"+js_remove+";$('#delete-window').modal('hide');\">" + karutaStr[LANG]["button-delete"] + "</button>";
	document.getElementById('delete-window-footer').innerHTML = buttons;
	$('#delete-window').modal('show');
};

//==================================
UIFactory["User"].remove = function(userid,from_page) 
//==================================
{
	var url = serverBCK_API+"/users/user/" + userid;
	$.ajax({
		type : "DELETE",
		dataType : "text",
		url : url,
		data : "",
		success : function(data) {
			if (from_page==null){
				fill_list_users();
				$("#user-refresh").click();
			}
			else if (from_page=="UsersGroup"){
				fill_list_usersgroups();
				$("#user-refresh").click();
			}
		}
	});
};

//==================================
UIFactory["User"].displaySelectMultipleActive = function(destid,type,lang)
//==================================
{
	$("#"+destid).html("");
	if (!UsersLoaded)
		UIFactory.User.loadAll();
	for ( var i = 0; i < UsersActive_list.length; i++) {
		var input = UsersActive_list[i].getSelector(null,null,'select_users');
		$("#"+destid).append($(input));
		$("#"+destid).append($("<br>"));
	}
};

//==================================
UIFactory["User"].displaySelectMultipleActive2 = function(selectedlist,destid,type,lang)
//==================================
{
	$("#"+destid).html("");
	if (!UsersLoaded)
		UIFactory.User.loadAll();
	for ( var i = 0; i < UsersActive_list.length; i++) {
		var checked = selectedlist.includes(UsersActive_list[i].id);
		if (!checked) {
			var input = UsersActive_list[i].getSelector(null,null,'select_users');
			$("#"+destid).append($(input));
			$("#"+destid).append($("<br>"));			
		}
	}
};

//==================================
UIFactory["User"].displaySelectActive = function(destid,type,lang)
//==================================
{
	$("#"+destid).html("");
	if (!UsersLoaded)
		UIFactory.User.loadAll();
	for ( var i = 0; i < UsersActive_list.length; i++) {
		var input = UsersActive_list[i].getRadio(null,null,'select_users');
		$("#"+destid).append($(input));
		$("#"+destid).append($("<br>"));
	}
};

//==================================
UIFactory["User"].create = function()
//==================================
{

	var xml = "";
	xml +="<?xml version='1.0' encoding='UTF-8'?>";
	xml +="<users>";
	xml +="<user>";
	xml +="	<username>"+$("#user_username").val()+"</username>";
	xml +="	<lastname>"+$("#user_lastname").val()+"</lastname>";
	xml +="	<firstname>"+$("#user_firstname").val()+"</firstname>";
	xml +="	<email>"+$("#user_email").val()+"</email>";
	xml +="	<phone_number>"+$("#user_phone").val()+"</phone_number>";
	xml +="	<other>"+$("#user_other").val()+"</other>";
	xml +="	<password>"+$("#user_password").val()+"</password>";
	xml +="	<active>"+$("input[name=user_active]:checked").val()+"</active>";
	xml +="	<admin>"+$("input[name=user_admin]:checked").val()+"</admin>";
	xml +="	<sharer>"+$("input[name=user_sharer]:checked").val()+"</sharer>";
	xml +="	<designer>"+$("input[name=user_designer]:checked").val()+"</designer>";
	xml +="	<substitute>"+$("input[name=user_substitute]:checked").val()+"</substitute>";
	xml +="</user>";
	xml +="</users>";
	var url = serverBCK_API+"/users";
	$.ajax({
		type : "POST",
		contentType: "application/xml",
		dataType : "xml",
		url : url,
		data : xml,
		success : function(data) {
			if ($("user",data).length==0)
				alert("USER CREATION ERROR");
			$("#user-refresh").click();
			//--------------------------
			$('#edit-window').modal('hide');
		},
		error : function(jqxhr,textStatus) {
			alertHTML("Error : "+jqxhr.responseText);
			//--------------------------
			$('#edit-window').modal('hide');
		}
	});
};

//==================================
UIFactory["User"].callCreateTestUser = function()
//==================================
{
	var js1 = "$('#edit-window').modal('hide')";
	var js2 = "UIFactory['User'].createTestUser()";
	var footer = "<button class='btn' onclick=\""+js2+";\">"+karutaStr[LANG]['Create']+"</button><button class='btn' onclick=\""+js1+";\">"+karutaStr[LANG]['Cancel']+"</button>";
	$("#edit-window-footer").html(footer);
	$("#edit-window-title").html(karutaStr[LANG]['create-test-user']);
	$("#edit-window-type").html("");
	var html = "";
	html += "<form id='metadata' class='form-horizontal'>";
	html += UIFactory["User"].getAttributeCreator("lastname","");
	html += UIFactory["User"].getAttributeCreator("firstname","");
	html +="<hr/>";
	html += UIFactory["User"].getAttributeCreator("username","");
	html += UIFactory["User"].getAttributeCreator("password","",true);
	html += "</form>";
	$("#edit-window-body").html(html);
	//--------------------------
	$('#edit-window').modal('show');
};

//==================================
UIFactory["User"].createTestUser = function()
//==================================
{

	var xml = "";
	xml +="<?xml version='1.0' encoding='UTF-8'?>";
	xml +="<users>";
	xml +="<user>";
	xml +="	<username>"+$("#user_username").val()+"</username>";
	xml +="	<lastname>"+$("#user_lastname").val()+"</lastname>";
	xml +="	<firstname>"+$("#user_firstname").val()+"</firstname>";
	xml +="	<other>"+$("#user_other").val()+"</other>";
	xml +="	<email>"+USER.email_node.text()+"</email>";
	xml +="	<email>"+USER.phone_node.text()+"</email>";
	xml +="	<password>"+$("#user_password").val()+"</password>";
	xml +="	<active>1</active>";
	xml +="	<admin>0</admin>";
	xml +="	<designer>0</designer>";
	xml +="	<substitute>0</substitute>";
	xml +="</user>";
	xml +="</users>";
	var url = serverBCK_API+"/users";
	$.ajax({
		type : "POST",
		contentType: "application/xml",
		dataType : "xml",
		url : url,
		data : xml,
		success : function(data) {
			$("#edit-window").modal('hide');
		},
		error : function(jqxhr,textStatus) {
			if (jqxhr.responseText.indexOf('Existing user or invalid input')>-1)
				alertHTML(karutaStr[LANG]['error-existing-login']);
			else
				alertHTML("Error : "+jqxhr.responseText);
		}
	});
};

//==================================
UIFactory["User"].setPassword = function(userid,value)
//==================================
{
	var username = "";
	if (userid==null) {
		userid = USER.id;
		username = USER.username_node.text();
	} else {
		username = Users_byid[userid].username_node.text();
	}
	var xml = "";
	xml +="<?xml version='1.0' encoding='UTF-8'?>";
	xml +="<user>";
	xml +="	<password>"+value+"</password>";
	xml +="</user>";
	var url = serverBCK_API+"/users/user/" + userid;
	$.ajax({
		type : "PUT",
		contentType: "application/xml",
		dataType : "text",
		url : url,
		data : xml,
		success : function(data) {
			alertHTML(karutaStr[LANG]['saved']);
			$('#edit-window').modal('hide');
		},
		error : function(jqxhr,textStatus) {
			alertHTML("Identification : "+jqxhr.responseText);
		}
	});
};

//==================================
UIFactory["User"].changePassword = function(userid,value)
//==================================
{
	var password_old = $("#user_password-old").val();
	var data = "<credential><login>"+USER.username+"</login><password>"+password_old+"</password></credential>";
	$.ajax({
		contentType: "application/xml",
		type : "POST",
		dataType : "text",
		url : serverBCK_API+"/credential/login",
		data: data,
		success : function(data) {
			//----------------------------
			var value2 = null;
			var username = "";
			if (userid==null) {
				userid = USER.id;
				username = USER.username_node.text();
			} else {
				username = Users_byid[userid].username_node.text();
			}
			if (value==null){
				value = $("#user_password-new").val();
				value2 = $("#user_confirm-password").val();
			}
			if (value2 == null || (value2 != null && value2 == value)) {
				var xml = "";
				xml +="<?xml version='1.0' encoding='UTF-8'?>";
				xml +="<user>";
				xml +="	<prevpass>"+password_old+"</prevpass>";
				xml +="	<password>"+value+"</password>";
				xml +="</user>";
				var url = serverBCK_API+"/users/user/" + userid;
				$.ajax({
					type : "PUT",
					contentType: "application/xml",
					dataType : "text",
					url : url,
					data : xml,
					success : function(data) {
						alertHTML(karutaStr[LANG]['saved']);
						$('#edit-window').modal('hide');
					}
				});
			} else {
				alertHTML(karutaStr[LANG]['password-mismatch']);
				UIFactory["User"].callChangePassword();
			}
			//----------------------------
		},
		error : function(jqxhr,textStatus) {
			alertHTML("Identification : "+jqxhr.responseText);
		}
	});
};

//==================================
UIFactory["User"].callChangePassword = function()
//==================================
{
	var js1 = "javascript:$('#edit-window').modal('hide')";
	var js2 = "javascript:UIFactory['User'].changePassword()";
	var footer = "<button class='btn' onclick=\""+js2+";\">"+karutaStr[LANG]['Change']+"</button><button class='btn' onclick=\""+js1+";\">"+karutaStr[LANG]['Close']+"</button>";
	$("#edit-window-footer").html(footer);
	$("#edit-window-title").html(karutaStr[LANG]['change_password']);
	$("#edit-window-type").html("");
	var html = "";
	html += "<form id='metadata' class='form-horizontal'>";
	html += UIFactory["User"].getPasswordCreator();
	html += "</form>";
	$("#edit-window-body").html(html);
	//--------------------------
	$('#edit-window').modal('show');

}

//==================================
UIFactory["User"].changePhoneNumber = function(type,userid)
//==================================
{
	try {
		const number = "+1" + $("#user_phone_number").val().replaceAll("-","").replace(/\s+/g, "");
		
		const url = (type=='register')? serverBCK+"/sms/register?number=" + number:serverBCK+"/sms/deregister?number=" + number;
		$.ajax({
			async:false,
			type : "POST",
			contentType: "application/x-www-form-urlencoded",
			url : url,
			success : function(data) {
				alertHTML(karutaStr[LANG]['sms-sent']);
			},
			error : function(data) {
				alertHTML("ERROR");
			}
		});
	}
	catch (e) {
		alertHTML("ERROR");
	}
};

//==================================
UIFactory["User"].changeUserPhoneNumber = function(type,u,n)
//==================================
{
	try {
		const number= "+1" + g_variables[n].replaceAll("-","").replace(/\s+/g, "");
		const userid = UIFactory.User.getid_bylogin(g_variables[u]); 
		let xml = "";
		xml +="<?xml version='1.0' encoding='UTF-8'?>";
		xml +="<user>";
		if (type=="register")
			xml +="<phone_number>"+number+"</phone_number>";
		else
			xml +="<phone_number></phone_number>";
		xml +="</user>";
		$.ajax({
			async : false,
			type : "PUT",
			contentType: "application/xml; charset=UTF-8",
			dataType : "text",
			url : serverBCK_API+"/users/user/"+userid,
			data : xml,
			success : function(data) {
				alertHTML(karutaStr[LANG]['sms-sent']);
			},
			error : function(data) {
				alertHTML("ERROR");
			}
		});
/*
		const url = (type=='register')? serverBCK+"/sms/register?number=" + number + "&userid="+g_variables[u] : serverBCK+"/sms/deregister?number=" + number + "&userid="+g_variables[u];
		$.ajax({
			async:false,
			type : "POST",
			contentType: "application/x-www-form-urlencoded",
			url : url,
			success : function(data) {
				alertHTML(karutaStr[LANG]['sms-sent']);
			},
			error : function(data) {
				alertHTML("ERROR");
			}
		});
*/
	}
	catch (e) {
		alertHTML("ERROR");
	}
};

//==================================
UIFactory["User"].confirmPhoneNumber = function()
//==================================
{
	try {
		const number = $("#user_confirm-number").val();
		const url = serverBCK+"/sms/confirm?number=" + number;
		$.ajax({
			async:false,
			type : "POST",
			contentType: "application/x-www-form-urlencoded",
			url : url,
			success : function(data) {
				alertHTML(karutaStr[LANG]['saved']);
			},
			error : function(data) {
				alertHTML(karutaStr[LANG]['saved']);
			}
		});
	}
	catch (e) {
		alertHTML(karutaStr[LANG]['saved']);
	}
};

//==================================
UIFactory["User"].confirmUserPhoneNumber = function(u,c)
//==================================
{
	try {
		const userid = UIFactory.User.getid_bylogin(g_variables[u]); 
		const url = serverBCK+"/sms/confirm?number=" + g_variables[c] + "&userid=" + userid;
		$.ajax({
			async:false,
			type : "POST",
			contentType: "application/x-www-form-urlencoded",
			url : url,
			success : function(data) {
				alertHTML(karutaStr[LANG]['saved']);
			},
			error : function(data) {
				alertHTML(karutaStr[LANG]['saved']);
			}
		});
	}
	catch (e) {
		alertHTML(karutaStr[LANG]['saved']);
	}
};

//==================================
UIFactory["User"].callChangePhoneNumber = function(type)
//==================================
{
	const js1 = "$('#edit-window').modal('hide')";
	const js2a = "UIFactory.User.changePhoneNumber('register')";
	const js2b = "UIFactory.User.changePhoneNumber('deregister')";
	const js3 = "UIFactory.User.confirmPhoneNumber()";
	const footer = "<button class='btn' onclick=\""+js1+";\">"+karutaStr[LANG]['Close']+"</button>";
	$("#edit-window-footer").html(footer);
	$("#edit-window-title").html(karutaStr[LANG]['change_phone_number']);
	$("#edit-window-type").html("");
	var html = "";
	html += "<form id='metadata' class='form-horizontal'>";
	html += "<div class='form-group row'>";
	html += "  <label class='col-3 control-label'>"+karutaStr[LANG]['phone']+"</label>";
	html += "  <div class='col-5'><input class='form-control' id='user_phone_number' type='text'></div>";
	html += "  <div class='col-4'><button type='button' class='btn' onclick=\""+js2a+";\">"+karutaStr[LANG]['Change']+"</button> <button type='button' class='btn' onclick=\""+js2b+";\">"+karutaStr[LANG]['button-delete']+"</button></div>";
	html += "</div>";
	html += "<div>" + karutaStr[LANG]['confirm-string'] + "</div><br>";
	html += "<div class='form-group row'>";
	html += "  <label class='col-3 control-label'>"+karutaStr[LANG]['confirm-number']+"</label>";
	html += "  <div class='col-5'><input class='form-control' id='user_confirm-number' type='text'></div>";
	html += "  <div class='col-4'><button class='btn' onclick=\""+js3+";\">"+karutaStr[LANG]['button-send']+"</button></div>";
	html += "</div>";
	html += "</form>";
	$("#edit-window-body").html(html);
	//--------------------------
	$('#edit-window').modal('show');

}

//==================================================
UIFactory["User"].getPasswordCreator = function()
//==================================================
{
	var html = "";
	html += UIFactory["User"].getAttributeCreator("password-old","",true);
	html += UIFactory["User"].getAttributeCreator("password-new","",true);
	html += UIFactory["User"].getAttributeCreator("confirm-password","",true);
	return html;
};

//==================================
UIFactory["User"].deleteTemporaryUsers = function()
//==================================
{
	var first = 0;
	var last = UsersActive_list.length;
	for (var i=first; i<last;i++){
		var user = UsersActive_list[i];
		try {
			if (user.username.split('-').length>4 || user.username.indexOf('#')>10)
				UIFactory.User.remove(user.id); 
		} 
		catch {}
	}
	$("#user-rightside-users-content3").html("");
}

//==================================
UIFactory["User"].removeUsers = function() 
//==================================
{
	$("#wait-window").modal('show');
	//----------------
	for (var i=0;i<UsersActive_list.length;i++){
		var userid = $(UsersActive_list[i]).attr("id");
		var url = serverBCK_API+"/users/user/" + userid;
		$.ajax({
			async:false,
			type : "DELETE",
			dataType : "text",
			url : url,
			data : "",
			success : function(data) {
			}
		});
	}
	$("#wait-window").modal('hide');
	fill_list_users();
	$("#user-refresh").click();
	//----------------
}



//==================================
function checkalluserempty() 
//==================================
{
	if( $('input[name=checkalluserempty]').is(':checked') ){
		$("input[name=empty-user").prop('checked',false);		
	} else {
		$("input[name=empty-user").prop('checked',true);
	}
}

//=======================================================================
function confirmDelTemporaryUsers() 
// =======================================================================
{
	document.getElementById('delete-window-body').innerHTML = karutaStr[LANG]["confirm-delete"];
	var buttons = "<button class='btn' onclick=\"javascript:$('#delete-window').modal('hide');\">" + karutaStr[LANG]["Cancel"] + "</button>";
	buttons += "<button class='btn btn-danger' onclick=\"javascript:$('#delete-window').modal('hide');UIFactory.User.deleteTemporaryUsers()\">" + karutaStr[LANG]["button-delete"] + "</button>";
	document.getElementById('delete-window-footer').innerHTML = buttons;
	$('#delete-window').modal('show');
}

//=======================================================================
function confirmDelEmptyUsers() 
// =======================================================================
{
	document.getElementById('delete-window-body').innerHTML = karutaStr[LANG]["confirm-delete"];
	var buttons = "<button class='btn' onclick=\"javascript:$('#delete-window').modal('hide');\">" + karutaStr[LANG]["Cancel"] + "</button>";
	buttons += "<button class='btn btn-danger' onclick=\"javascript:$('#delete-window').modal('hide');UIFactory.User.deleteEmptyUsers()\">" + karutaStr[LANG]["button-delete"] + "</button>";
	document.getElementById('delete-window-footer').innerHTML = buttons;
	$('#delete-window').modal('show');
}

//==================================
UIFactory["User"].deleteEmptyUsers = function() 
//==================================
{
	$("#wait-window").modal('show');
	//----------------
	var selectedlist = $("input[name=empty-user]").filter(':checked');
	$.ajaxSetup({async: false});
	for (var i=0;i<selectedlist.length;i++){
		var userid = $(selectedlist[i]).attr('id').substring(5);
		UIFactory.User.remove(userid,'users');
		$("#user-rightside-users-content4_"+userid).hide();
	}
	$("#wait-window").modal('hide');
	$.ajaxSetup({async: true});
	//----------------
}

//======================
UIFactory["User"].prototype.getAdminUserMenu = function(type,gid)
//======================
{	
	var html = "";
	html += "<div class='btn-group'>";
	if (type=='list') {
		html += " <span class='button btn' onclick=\"UIFactory['User'].edit('"+this.id+"')\" data-title='"+karutaStr[LANG]["button-edit"]+"' relx='tooltip'>";
		html += "<span class='fas fa-pencil-alt'/>";
		html += "</span>";
		if (this.username_node.text()!='root' && this.username_node.text()!='public' && this.username_node.text()!='sys_public') {
			html += "<span class='button btn' onclick=\"UIFactory['User'].confirmRemove('"+this.id+"')\" data-title='"+karutaStr[LANG]["button-delete"]+"' relx='tooltip'>";
			html += "<span class='fa fa-trash-alt'/>";
			html += "</span>";
		}
	}
	if (type=="list-ondrop") {
		html += "<span class='button btn' onclick=\"UIFactory['UsersGroup'].confirmRemove('"+gid+"','"+this.id+"')\" data-title='"+karutaStr[LANG]["button-delete"]+"' relx='tooltip'>";
		html += "<span class='fa fa-trash-alt'/>";
		html += "</span>";				
	}

	//----------------------------------
	if (type!='list3' && type!="list-ondrop") {
		//----------------------------------
		html += "<span class='button btn' onclick=\"UIFactory['UsersGroup'].displayGroupsByUser('"+this.id+"',true)\"";
		if (this.username_node.text()!='root' && this.username_node.text()!='public') {
			html += ">";
		} else {
			html += " disabled='true'>";
		}
		html += "<span class='fa fa-users fa-lg'/>";
		html += "</span>";
		//----------------------------------
		if (this.username_node.text()!='root') {
			html += "<span class='button btn' onclick=\"UIFactory.Portfolio.displayUserPortfolios('"+this.id+"','"+this.firstname+"','"+this.lastname+"',false,true)\">";
			html += "<span class='fa fa-file'/>";
			html += "</span>";
		}
	}
	//----------------------------------
	html += "</div>";
	return html;
}
