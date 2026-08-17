/** 
 * Raet_ModuleIntegration.js
 * @NApiVersion 2.x
 * @NModuleScope Public 
 */

  /* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
  ||                                                              ||
  ||  File Name: Raet_ModuleIntegration.js					      ||
  ||                                                              ||
  ||  Version Date         Author   Remarks                   	  ||
  ||  1.0     Sep 17 2020  DG		RAET's Api Integration Module ||
   \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */

  define(['N/https','N/file','N/search','N/record','N/error','N/log','N/translation','N/runtime'],

    function(https,file,search,record,error,log,translation,runtime) {

      function GetJournal(context) {
		  
		//context= {subsidiary: , dateFrom: (Format: yyyy-MM-dd), dateTo: (Format: yyyy-MM-dd)}
	  
		/* Variables de prueba */
		//var subsidiary = '2';
		//var date_from = '2020-05-01';
		//var date_to = '2020-05-31';
		
		var subsidiary = context.subsidiary;
		var date_from = context.dateFrom;
		var date_to = context.dateTo;

		/* Constantes*/
		var USERNAME = '';
		var PASSWORD = '';
		var GRANT_TYPE = '';
		var TENANT_ID = '';
		var URI_LOGIN = '';
		var URI_TENANT = '';

		var URI_JOURNAL = '';
		var URI_JOURNAL_LINE = '';
		var URI_JOURNAL_DETAIL = '';

		var ID_CABINET ='';

		var IS_CORRECT=false;
		var RAET_INTEGRATION_ERROR='';

		var RAET_CONFIG = 'customrecord_raet_config';
		var RAET_STRING = 'custcollection_raet_strings';

		try {

			searchCONFIG = search.create({
			type: RAET_CONFIG,
			columns: ['custrecord_raet_config_username', 'custrecord_raet_config_password', 'custrecord_raet_config_grat_type',
			'custrecord_raet_config_tenant_id', 'custrecord_raet_config_login','custrecord_raet_config_tenant',
			'custrecord_raet_config_endpoint1', 'custrecord_raet_config_endpoint2' , 'custrecord_raet_config_endpoint3','custrecord_raet_config_id_cabinet'
			],
			filters: [
			  ['custrecord_raet_config_subsidiary.internalid', 'is', subsidiary]
			]
			});

			resultCONFIG = searchCONFIG.run().getRange(0, 10);

			if (resultCONFIG != null && resultCONFIG.length > 0) {

			row = resultCONFIG[0].columns;
			USERNAME = resultCONFIG[0].getValue(row[0]);
			PASSWORD = resultCONFIG[0].getValue(row[1]);
			GRANT_TYPE = resultCONFIG[0].getValue(row[2]);
			TENANT_ID = resultCONFIG[0].getValue(row[3]);
			URI_LOGIN = resultCONFIG[0].getValue(row[4]);
			URI_TENANT = resultCONFIG[0].getValue(row[5]);

			URI_JOURNAL = resultCONFIG[0].getValue(row[6]);
			URI_JOURNAL_LINE  = resultCONFIG[0].getValue(row[7]);
			URI_JOURNAL_DETAIL = resultCONFIG[0].getValue(row[8]);

			ID_CABINET = resultCONFIG[0].getValue(row[9]);

			IS_CORRECT = true;
			}
			else
			{	
			throw error.create({name: 'RAET_INTEGRATION', message: translation.get({collection: RAET_STRING,key:'RAET_INTEGRATION_ERROR_SUBSIDIARYCONFIG'})(),notifyOff: false});
			}

			if(IS_CORRECT)
			{


			var bodyString = [];
			bodyString.push('username=' + USERNAME);
			bodyString.push('password=' + PASSWORD); 
			bodyString.push('grant_type=' + GRANT_TYPE);
			var strBody=bodyString.join('&');  

			/*Headers Global*/
			var objHeaders = {};
			objHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
			objHeaders['Accept'] = 'application/json';
						   
			var objRequest = {};
			objRequest.url = URI_LOGIN;
			objRequest.body =strBody;
			objRequest.headers = objHeaders;
			objRequest.method = https.Method.POST;

			var objResponse = https.request(objRequest);
			
			if (objResponse.code != 200 || objResponse.body == null || objResponse.body.length == 0)
			{	
			throw error.create({name: 'RAET_INTEGRATION', message: translation.get({collection: RAET_STRING,key:'RAET_INTEGRATION_ERROR_LOGINRAET'})({params:[objResponse.code]}),notifyOff: false});
			}
			
			var objAUTH=JSON.parse(objResponse.body);

			objHeaders['Authorization']='Bearer '+objAUTH.access_token;

			var objRequestTenant = {};
			objRequestTenant.url = URI_TENANT;               
			objRequestTenant.headers = objHeaders;              
			objRequestTenant.method = https.Method.GET;

			var objResponse2=https.request(objRequestTenant);
			
			if (objResponse2.code != 200 || objResponse2.body == null || objResponse2.body.length == 0)
			{	
			throw error.create({name: 'RAET_INTEGRATION', message: translation.get({collection: RAET_STRING,key:'RAET_INTEGRATION_ERROR_TENANTRAET'})({params:[objResponse2.code]}),notifyOff: false});
			}
			
			var bodyTenant=JSON.parse(objResponse2.body);
			var resultTenant=false;
			for (var x in bodyTenant) {
			if (bodyTenant[x].Id == TENANT_ID ){
			resultTenant=true;
			break;
			}
			}
			if(!resultTenant)
			{
			throw error.create({name: 'RAET_INTEGRATION', message: translation.get({collection: RAET_STRING,key:'RAET_INTEGRATION_ERROR_TENANTERROR'})(),notifyOff: false});
			}
			
			objHeaders['X-RAET-Tenant-Id'] = TENANT_ID;

			var strParams='?dateFrom={DATEFROM}&dateTo={DATETO}';
			strParams=strParams.replace("{DATEFROM}", date_from);
			strParams=strParams.replace("{DATETO}", date_to);
						   
			var objRequestJournal = {};
			objRequestJournal.url = URI_JOURNAL+strParams;             
			objRequestJournal.headers = objHeaders;
			objRequestJournal.method = https.Method.GET;

			var objResponse3=https.request(objRequestJournal);
			
			if (objResponse3.code != 200 || objResponse3.body == null || objResponse3.body.length == 0)
			{	
			throw error.create({name: 'RAET_INTEGRATION', message: translation.get({collection: RAET_STRING,key:'RAET_INTEGRATION_ERROR_JOURNAL'})({params:[objResponse3.code]}),notifyOff: false});
			}
			
			var respuesta=JSON.parse(objResponse3.body);
			var objTrama= respuesta.values

			//DATOS PARA CARPETA
			
			var namefolderSUB='Subsidiary_'+subsidiary;
			
			//Validación para OW
			var featureSubs = runtime.isFeatureInEffect({
            feature: "SUBSIDIARIES"
			});
			
			if (featureSubs)
			{
			
			//SUB
			searchSUB = search.create({
			type: search.Type.SUBSIDIARY,
			columns: ['internalid','legalname'],
			filters: [
			  ['internalid', 'anyof', subsidiary]
			]
			});

			var resultSUB = searchSUB.run().getRange(0, 10);
			

			if (resultSUB != null && resultSUB.length > 0) {
			row = resultSUB[0].columns;
			namefolderSUB = resultSUB[0].getValue(row[1]);
			}
			
			}
							
			//MES
			var namefolderMES=date_to.split('-')[0]+'_'+date_to.split('-')[1];

			//CREAR CARPETA SUB
			var busquedafolder = search.create({
			type: 'folder',
			columns: ['internalid', 'name'],
			filters: [
			  ['name', 'is', namefolderSUB], 'and', ['parent', 'is', ID_CABINET]
			]
			});

			ResultSet = busquedafolder.run().getRange(0, 10);
			var SubOf = '';
			if (ResultSet == null || ResultSet.length == 0) {
			SubOf = record.create({
			  type: 'folder'
			});
			SubOf.setValue('name', namefolderSUB);
			SubOf.setValue('parent', ID_CABINET);
			} else {
			SubOf = record.load({
			  type: 'folder',
			  id: ResultSet[0].id
			});
			}
			var ID_FOLDERSUB = SubOf.save();

			//CREAR CARPETA MES
			var busquedafolder2 = search.create({
			type: 'folder',
			columns: ['internalid', 'name'],
			filters: [
			  ['name', 'is', namefolderMES], 'and', ['parent', 'is', ID_FOLDERSUB]
			]
			});

			ResultSet2 = busquedafolder2.run().getRange(0, 10);
			var SubOf2 = '';
			if (ResultSet2 == null || ResultSet2.length == 0) {
			SubOf2 = record.create({
			  type: 'folder'
			});
			SubOf2.setValue('name', namefolderMES);
			SubOf2.setValue('parent', ID_FOLDERSUB);
			} else {
			SubOf2 = record.load({
			  type: 'folder',
			  id: ResultSet2[0].id
			});
			}
			var ID_FOLDERMES = SubOf2.save();

			//GRABAR JOURNAL EN CARPETA
			var namefile = 'RAET_JOURNAL_'+date_to+'.txt'

			var fileObj = file.create({
				name: namefile,
				fileType: file.Type.PLAINTEXT,
				contents: objResponse3.body,
				folder: ID_FOLDERMES
			});
			var fileIdObj = fileObj.save();

			//FIN

			for (var x in objTrama) {

			var urllinea2=URI_JOURNAL_LINE.replace("{id}", objTrama[x].id);

			var strParams2='?pageSize='+objTrama[x].journalLines;
						   
			var objRequestLine = {};
			objRequestLine.url = urllinea2+strParams2;             
			objRequestLine.headers = objHeaders;
			objRequestLine.method = https.Method.GET;

			var strBodyline=https.request(objRequestLine);
			
			if (strBodyline.code != 200 || strBodyline.body == null || strBodyline.body.length == 0)
			{	
			throw error.create({name: 'RAET_INTEGRATION', message: translation.get({collection: RAET_STRING,key:'RAET_INTEGRATION_ERROR_JOURNALLINE'})({params:[strBodyline.code]}),notifyOff: false});
			}

			var objlinea=JSON.parse(strBodyline.body);

			//GRABAR JOURNAL LINE EN CARPETA
			var namefileLine = 'RAET_JOURNAL_LINE_'+objTrama[x].id+'_'+date_to+'.txt'

			var fileObjLine = file.create({
				name: namefileLine,
				fileType: file.Type.PLAINTEXT,
				contents: strBodyline.body,
				folder: ID_FOLDERMES
			});
			var fileIdObjLine = fileObjLine.save();

			//FIN

			//Parseo de campos

			var objrows=objlinea.values;
			objTrama[x].lines=objrows;
			delete objTrama[x].models;

			//JOURNAL DETAIL
			var urllinea3=URI_JOURNAL_DETAIL.replace("{id}", objTrama[x].id);
						   
			var objRequestDetail = {};
			objRequestDetail.url = urllinea3;             
			objRequestDetail.headers = objHeaders;
			objRequestDetail.method = https.Method.GET;

			var strBodyDetail=https.request(objRequestDetail);


			if (strBodyDetail.code == 200 && strBodyDetail.body != null && strBodyDetail.body.length > 0)
			{
			//GRABAR JOURNAL LINE EN CARPETA
			var namefileDetail = 'RAET_JOURNAL_DETAIL_'+objTrama[x].id+'_'+date_to+'.zip'

			var fileObjDetail = file.create({
				name: namefileDetail,
				fileType: file.Type.ZIP,
				contents: strBodyDetail.body,
				folder: ID_FOLDERMES
			});
			var fileIdObjDetail = fileObjDetail.save();

			//FIN
			}

			} 

			//log.debug("trama",respuesta);

			}
			else
			{
			throw error.create({name: 'RAET_INTEGRATION', message: translation.get({collection: RAET_STRING,key:'RAET_INTEGRATION_ERROR_ERRORCONFIG'})(),notifyOff: false});
			}
		} catch (e) {
			log.error("ERROR", e.message);
			throw e;
		}
		
	    return respuesta;
      }
	  
      return {

        GetJournal: GetJournal

      };

    });