/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
define(['./NS Reporte de Gastos PE/NS_Library_AutomatedExpensesRequest', 'N/ui/dialog', 'N/search', 'N/record','N/runtime','N/https','N/url','N/ui/message','./NS_Library_CreateNumberER.js'],
  function(ProcesoReporteDeGastosPeRequest,  dialog, search, record, runtime,https,url,message,createNumberER) {

        var employee;
        var subsidiary = '';
        var recordType = '';
        var transaccion;
  		var name;
  		var messageBox, MsgError,myMsg,numberName

    function fieldChangeWithReporteDeGastoPeProcess(scriptContext) {
      var isValidate = true;
      try {
        var subsidiary = scriptContext.currentRecord.getValue('subsidiary');
        var feature = ProcesoReporteDeGastosPeRequest.subsidiaryIsAvailable(subsidiary);
        if (feature.status) {
          var context = scriptContext.currentRecord;
          var field = scriptContext.fieldId;
          if (field == 'custbody_ns_number_er') {
            var MessageManager = ProcesoReporteDeGastosPeRequest.MessageManager;
            var checkId = context.id;
            var numberEr = context.getValue(field);
            if (numberEr) {
              var response = ProcesoReporteDeGastosPeRequest.getRelatedCheckTransactionByNumber(numberEr, checkId);
              if (response.status == true) {
                var relatedTransactions = response.data;
                if (relatedTransactions.length > 0) {
                  context.setValue(field, "", false);
                  isValidate = false;
                  alert(MessageManager.get('message_002'));
                }
              } else {
                alert(MessageManager.get('message_001'));
                console.log("error", reponse.error);
                isValidate = false;
              }
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
      return isValidate;
    }


    function pageInit(scriptContext) {
      var recordContext = scriptContext.currentRecord;
      var currentUrl = document.location.href;
      var url = new URL(currentUrl);
      var report = url.searchParams.get("custbody_ns_report_type");
      transaccion = recordContext.type;
      employee = url.searchParams.get("entity");
      var number = url.searchParams.get("custbody_ns_number_er");
      numberName = url.searchParams.get("numberName");
      if(report !== null && employee !== null && number !== null){

        recordContext.setValue({
                        fieldId: 'custbody_ns_report_type',
                        value: report
                    });
        myMsg = message.create({
        title: "Número Creado!",
        message: '<div style="color:black;"><b>'+'NS NUMBER ER se creo exitosamente con el siguiente valor: '+'</b>'
                            +'<b style="color: green">'+ numberName+'</b></div>',
        type: message.Type.CONFIRMATION
   		 });
    	myMsg.show();
      }else{
        if (!recordContext.id) {
        recordContext.setValue("custbody_ns_number_er", "");
      }
      }

    }

    function fieldChanged(scriptContext) {
            var currentRecord = scriptContext.currentRecord;
     		var currentUrl = document.location.href;
      		var url = new URL(currentUrl);
     		var report = url.searchParams.get("custbody_ns_report_type");
      		employee = url.searchParams.get("entity");
      		var number = url.searchParams.get("custbody_ns_number_er");
            currentRecordAux = currentRecord;
            name = currentRecord.getValue('entity');
            recordType = currentRecord.getValue('custbody_ns_report_type');
      		var fieldId = scriptContext.fieldId;
     		if (fieldId == 'custbody_ns_report_type'){
         		if(report !== null && employee !== null && number !== null){
         				currentRecord.setValue({
                        fieldId: 'custbody_ns_number_er',
                        value: number
                    });
       			}
      		}
        }

    function validateField(scriptContext) {
      var isValidate = true;
      isValidate = fieldChangeWithReporteDeGastoPeProcess(scriptContext);
      return isValidate;
    }

  	function createNumber(){
          createNumberER.RunSuiteletCreateNumber(name,recordType,transaccion);
    }


    return {
      pageInit: pageInit,
      validateField: validateField,
      fieldChanged: fieldChanged,
      createNumber: createNumber
    };

  });