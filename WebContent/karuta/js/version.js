 // Don't modify these two next lines, it's updated automatically by the maven package commands
var karuta_version = "@project.version@";
var karuta_date = "@build.timestamp@";

const karuta_version_eportfolium = 'eportfolium-3.148.0';
const karuta_date_eportfolium = '2026-12-14';

var karuta_backend_version = "?";
var karuta_backend_date = "?";
var karuta_fileserver_version = "?";
var karuta_fileserver_date = "?";

// 3.26.0 new functionality for svg report - 2024/02/22
// 3.27.0 new functionality sharing with qrcode - 2024/03/02
// 3.28.0 new functionality fontsizes added in svg report - 2024/03/02
// 3.29.0 new functionality URL2Portfolio autocompletion - 2024/03/09
// 3.30.0 Batch for-each-node enhancement  - 2024/03/15
// 3.31.0 configuration files loading  - 2024/03/16
// 3.32.0 Batch - new commands : clear-log, write-log, hide-log, reload-node, reload-unit - 2024/03/17
// 3.33.0 Change ownership search if more 200 users - 2024/03/20
// 3.34.0 Batch - Label filter on for-each-tree
// 3.35.0 Fix - CSS for media print
// 3.36.0 Report - Variable Enhancement
// 3.37.0 Feat - CSS for media print Enhancement 
// 3.38.0 Bug fixed - get_get_resource updated part of importmultiple
// 3.39.0 Bug fixed - all input texts are sanitized - script tag and javascript word are deleted
// 3.39.1 Bug fixed - get_resource - display_value did not work
// 3.40.0 Feat - get_resource and get_get_resource import multiple can use semtag+semtag2
// 3.41.0 Feat - New attribute Sharer for user
// 3.42.0 Feat - Batch Error Management
// 3.42.1 Fix  - Autoload when more than one portfolios are visible
// 3.43.0 Feat - Get_Resource - checkbox display
// 3.44.0 Feat - new function for designer : setNoceCodeWithDate(nodeid) - 2024-04-04
// 3.44.1 Fix  - error due to the JS function resourceCodecontains which had two definitions. test if value': is present or not - 2024-04-24
// 3.45.0 Feat - verification of not existing code when duplicatte or instantiate - 2024-04-24
// 3.46.0 Feat - userrole added on PUT for porfolios with multi-roles - 2024-04-24
// 3.47.0 Feat - new jquery function for report and batch : hasChildSemtagAndResourceTextContains, hasChildSemtagAndResourceTextNotEmpty - 2024-04-29
// 3.48.0 Feat - Report - Collapsable Section can be open or closed - 2024-04-28
// 3.49.0 Feat - Batch - new component : for-each-group-user - 2024-04-30
// 3.49.1 Fix  - Type Dashboard Editor - CSV rôle was missing - 2024-06-17
// 3.50.0 Feat - Multi-role - userrole in GET Node - 2024-06-17
// 3.50.1 Fix  - Batch - for-each-tree search code and label of direct child - 2024-06-19
// 3.50.2 Fix  - Get_Get_Resource - click : no pointer if not selectable - 2024-06-20
// 3.51.0 Feat - Multi-role - userrole management in direct  - 2024-06-26
// 3.51.1 Fix  - Mistyping  in user creation - 2024-06-30
// 3.52.0 Feat - Multi-role - userrole management - 2024-06-30
// 3.53.0 Feat - class with role added when select role to be able to hide some role - 2024-07-03
// 3.53.1 Fix  - if user was designer and another role in a portfolio, designer was the default role - 2024-07-09
// 3.53.2 Fix  - sometimes get-get-resource not updated - references has been changed - 2024-07-17
// 3.54.0 Feat - Batch - new function to update node comments 2024-08-03
// 3.54.1 Fix  - Public.js for multi-role management 2024-08-20
// 3.55.0 Feat - Adding Technical Support Email Subject  2024-08-26
// 3.55.1 Fix -  Get_Resource - portfolio cleancode deleted (@ in portfoliocode was deleted) 2024-09-03
// 3.56.0 Fix-Feat -  Fix type_node (username test) - Fix Get_resource (when image file is missing) - Feat - js when eltDisplayed  2024-11-01
// 3.56.1 Fix - importnode did not work with tree reference - 2024-11-05
// 3.57.0 Feat - Stack for current node and imported node in batch
// 3.57.1 Fix - Error with designer playing role and node editable in line
// 3.57.2 Fix - Error with designer playing role and node visible by designer only
// 3.57.3 Fix - QRCode was sometimes displayed twice
// 3.57.4 Fix - Help was displayed for role played by designer when help role is designer
// 3.58.0 Feat - Management of plugins
// 3.58.1 Fix - Management of plugins : Menu elts - Roles : Error when menuroles equals <menus/>
// 3.58.2 Fix - Batch - error when reexecute create-tree - 2024-12-03
// 3.59.0 Feat - Configuration CSS - var page-title-text-color added - Print porfolio functionality - 2024-12-16
// 3.60.0 Feat - Configuration CSS - var page-title-text-color added - played role management - 2024-12-23
// 3.61.0 Feat - Get_Resource checkbox in view mode - 2024-12-31
// 3.62.0 Feat - New:  semanictag not-visible-in-menu - 2025-01-19
// 3.63.0 FEAT new way to build project - version is added in html for js and css files
// 3.64.0 FEAT using variable in table variables in report is possible
// 3.65.0 FEAT - new way to erase variables in report reference
// 3.66.0 FEAT - new CSS class ellipsis
// 3.66.1 FIX - new CSS to hide print button on root except if for print portfolio
// 3.67.0 FEAT - submenu in asmstructure - FIX - table date sorter﻿
// 3.68.0 FEAT - recursive horizontal submenu in asmstructure
// 3.69.0 FEAT - menu can be limited to one level using one-level-menu class
// 3.69.1 FIX - variables with $ in report
// 3.70.0 FEAT - Batch for-each-tree built-in variables treecode and treelabel are available
// 3.70.1 FIX   - create folder - veification of existng code by the server
// 3.71.0 FEAT   -  Report : new for-each-usergroup, for-each-portfoliogroup - Batch: new for-each-group-portfolio
// 3.72.0 FEAT   -  Get_resource : usergroup  / portfoliogroup
// 3.72.1 FIX   -  Get_Get_resource : error when inline and using variables in query
// 3.73.0 FEAT   -  enhancement Get_Resource and Get_Get_resource
// 3.74.0 FEAT   -  Get_Get_resource usergroup and portfoliogroup
// 3.75.0 FEAT - Calendar can be used in form and batch
// 3.75.1 FIX - Calendar Date.parse
// 3.76.0 FEAT  -  Batch and usergroup enhancement
// 3.77.0 FEAT  -  Batch enhancement
// 3.78.0 FEAT  -  BATCH join-leave group modified to be used with get_resource and get_get_resource group in form
// 3.79.0 FIX - Get_resource in node
// 3.79.1 FIX - Get_resource in node
// 3.79.2 FIX - Report submission in report
// 3.79.3 FIX - Get_Resource special characters in inline mode
// 3.80.0 FEAT - Get_Resource on portfolios - Batch archive folder
// 3.80.1 FIX - Batch import-node - no import if test exists and returns nothing
// 3.80.2 FIX - url not well defined when sharing 2world
// 3.81.0 FEAT - Report Rounded Percentage addes
// 3.81.1 FIX - display portfolios of a user
// 3.81.2 FIX - Import multiple and nodes allready added
// 3.81.3 FIX - Batch - test in import-node
// 3.82.0 FEAT - Report sort in for-each-portfolio with ##current_portfoliogroup## keyword
// 3.82.1 FIX - Batch - join-usergroup with variable
// 3.83.0 FEAT - Batch, Report, Get_Resource - multiple new functionalities
// 3.83.1 FIX - Get_resource with #portfolios+role= - userrole added in preview
// 3.83.2 FIX - call with userrole
// 3.84.0 FEAT - variables can be used wuth for-each-usergroup, for-each-portfoliogroup and in get_get_rtesource
// 3.84.1 FIX - Get_Get_resource completion
// 3.85.0 FEAT - usergroup changed to persongroup in metadata ('user' was changed to userid at instantiation) - Viewer pdf inline in Document
// 3.86.0 FEAT - Batch update-get-get-resource added
// 3.87.0 FEAT - multiples updates
// 3.88.0 FEAT - Batch url2portfolio attributes added
// 3.89.0 FIX - edit mode
// 3.90.0 FIX - report - usersgroup
// 3.91.0 FEAT - report - for-each-node userrole added and previewpage at cursor position
// 3.92.0 BUG - Back Arrow did not always retrun to the first page
// 3.93.0 BUG - update-user needs password if not logged as root
// 3.94.0 FEAT - Report\Batch - node resource can be filename
// 3.95.0 BUG - Display of group of portfolios or users
// 3.96.0 FEAT - Designer/creator can update user in batch
// 3.97.0 FEAT - Message for forgotten password has been changed.
// 3.98.0 FEAT - position of preview page at cursor position.
// 3.99.0 FIX - Report - node resource with variable
// 3.100.0 FEAT - Portfolio list is sortable
// 3.101.0 FIX - Portfolio list is sortable but not in portfolio group view
// 3.102.0 FIX - Portfolio list - display when label or code are edited
// 3.103.0 FEAT - function eraseGet_Get_resource
// 3.104.0 FEAT - Get_Resource - Get persons of a group - #persongroup.{grouplabe}.first-last-name
// 3.105.0 FIX - Batch : correction test de import-node
// 3.106.0 FEAT - new functions: eraseResource(nodeid,tags) and eraseAllChildren(nodeid,types)
// 3.107.0 FEAT - REPORT: new component update-resource
// 3.108.0 FEAT - BATCH : progress bar
// 3.109.0 FIX - eraseAllChildren : do not erase dashboard node
// 3.110.0 FIX - Get_resource #persongroup
// 3.111.0 FIX - Tooltip disabled for portfolio list on touch screen
// 3.111.1 FIX - Tooltip disabled for portfolio list on touch screen
// 3.112.0 FEAT - various features
// 3.113.0 FEAT - GetGetResource completion with person or portfolio label
// 3.114.0 FEAT - GetResource GetGetResource with person, portfolio, groups
// 3.114.1 FIX - GetResource GetGetResource with person, portfolio, groups
// 3.114.2 FIX - GetResource cleancode-multiple - list of portfolios
// 3.114.3 FIX - GetGetResource varaible undefined
// 3.115.0 FEAT - report: sharing - aggregate avg int and half int
// 3.115.1 FIX - cleanCode dans multiple
// 3.116.0 FEAT - Users List unsharing and deleting portfolio enabled
// 3.116.1 FIX - CleanCode test if variable==null
// 3.117.0 FEAT - Batch optimsation for-each-tree with code= and share-tree with variables g_userids
// 3.117.1 FIX - PreviewPage variable userrole is set if role is provided 
// 3.117.2 FIX - displayBack - menu was not the goog one if portfolio changed 
// 3.118.0 FEAT - Report : url2portfolio with role 
// 3.119.0 FEAT - Batch - share-trees added 
// 3.119.1 Fix - Batch : write-log 
// 3.120.0 FEAT - Query .resourceCodeNotContains() added 
// 3.120.1 FIX - Position in the page 
// 3.120.2 FIX - Position in the page 
// 3.120.3 FIX - eraseAllchildren except for Report and Dashboard 
// 3.121.0 FIX - Field g-select-variable, FIX - GetGetResource allreadyadded, FEAT GetResource optimization 
// 3.122.0 FEAT - Report rounded average and pourcentage 
// 3.122.1 Fix - Type_usergroup fct displayContent 
// 3.123.0 FEAT - jquery utcGreater and utcLower accepts operation 
// 3.123.1 FIX - Calendar error in utc conversion 
// 3.124.0 FEAT - a file may be added to force password change
// 3.124.1 FIX - Get_Resource error when using portfoliolabel keyword 
// 3.125.0 FEAT - copy button visible for crator in list of portfolios 
// 3.125.1 FIX - Report : preview2unit with user-role 
// 3.125.2 FIX - Get_Resource : completion with group   - 2026-05-07 10:34:10
// 3.125.3 FIX - Login - to avoid to be logged as Public Account   - 2026-05-21 11:12:02
// 3.125.4 FIX - Update Tools in French   - 2026-05-23 09:00:39
// 3.125.5 FIX - AsmStructure node style fixed when first node  - 2026-05-23 11:03:35
// 3.126.0 FEAT - userrole added for update-resource in report - FIX - url2portfolio uuid attribute  - 2026-05-29 02:31:05
// 3.126.1 FIX - function autocomplete  - 2026-06-03 01:08:24
// 3.127.0 FEAT - Report for-each-person displays info at each person  - 2026-06-03 03:10:42
// 3.127.1 FIX - Report for-each-person displays info at each person - temporarily removed - Type_Node_Menu.js - multiroles in menu  - 2026-06-05 04:09:25
// 3.127.2 FIX - update-resource when user has more than one role - 2026-06-21 12:24:40
// 3.127.3 FIX - get_resource and get_get_resource autocomplete fixed - 2026-07-13 04:07:04
// 3.127.4 FIX - get_resource and get_get_resource autocomplete update button fixed - 2026-07-15 10:23:09
// 3.127.5 FIX - minor corrections - 2026-07-30 10:56:07
// 3.127.6 FEAT - testAuthorization - FIX - minor corrections - 2026-08-04 12:29:25
// 3.127.7 FIX - minor corrections - 2026-08-11 03:05:57
// 3.127.8 FEAT - value added in g-select-variable - 2026-08-19 05:31:49
// 3.128.0 FEAT - keyword nochange added in batch update-resource - 2026-08-22 09:47:07
// 3.129.0 FEAT - message to avoid to close window when processing a batch - 2026-08-22 01:58:54
// 3.129.1 FIX - Get_Resource Completion with group - 2026-09-14 12:02:12
// 3.129.2 FIX - Batch inactivate function - 2026-09-15 03:25:42
// 3.130.0 FEAT : message to user when executing a batch - 2026-09-20 02:43:10
// 3.131.0 FEAT : new function deleteChildren - 2026-09-24 12:10:56
// 3.132.0 FEAT : new function submitParentPage - 2026-09-28 02:26:32
// 3.133.0 FEAT : new alert for batch - 2026-09-29 11:39:42
// 3.133.0a TEST :  batch - 2026-10-01 04:49:13
// 3.134.0 FEAT :  batch update-proxy-byid - 2026-10-02 02:15:12
// 3.134.1 FIX :  confirmSubmitParentPage with more parameters - 2026-10-03 11:46:40
// 3.135.0 FEAT - Get_resource last-first-name option added - 2026-10-07 03:43:33
// 3.136.0 FEAT - report x-y-axis with variable - 2026-10-07 06:41:39
// 3.137.0 FEAT - Batch - not display if error - 2026-10-11 11:56:51
// 3.137.1 FIX - Batch - async error - 2026-10-12 05:53:57
// 3.137.2 FIX - Batch - for-each-node test - 2026-10-13 05:10:44
// 3.138.0 FEAT - New Function copyToImport - 2026-10-14 12:20:39
// 3.139.0 FEAT - BATCH - not-error for each batch action - 2026-10-15 01:32:57
// 3.140.0 FEAT - Get_Get_resource sort on lastname - PortfolioFolder no systematic reload - 2026-10-30 03:33:50
// 3.140.1 FIX - Get_Get_resource - Batch - 2026-11-04 04:21:37
// 3.141.0 FEAT - Usergroup portfoliogropup list optimized - 2026-11-10 02:53:20
// 3.141.1 FIX - GetGetResource and groups - 2026-11-18 09:53:58
// 3.142.0 FEAT- ROME French competencies repository access - 2026-11-20 05:46:11
// 3.143.0 FEAT- Portfolios list optimization - 2026-11-21 11:19:25
// 3.144.0 FEAT- Batch - new element variable-table - 2026-11-26 10:54:41
// 3.144.1 FIX- Batch - update-proxy-byid - 2026-12-01 06:15:13
// 3.144.2 FIX- Batch - for-each-usergroup - 2026-12-02 02:05:27
// 3.145.0 FEAT Menu Get_multiple - function can be used in semtag - 2026-12-03 02:32:15
// 3.146.0 FEAT - Utilities - 2026-12-04 01:53:26
// 3.146.1 FIX - minor corrections - 2026-12-06 12:24:04
// 3.147.0 FEAT - password sent by sms - 2026-12-09 02:08:22
// 3.148.0 FEAT - password sent by sms - screen added - 2026-12-14 02:50:49