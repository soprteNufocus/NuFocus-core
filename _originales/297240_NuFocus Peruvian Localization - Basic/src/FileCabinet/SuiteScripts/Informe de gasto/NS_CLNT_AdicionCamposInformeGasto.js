/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define(['N/log', 'N/search','N/url','N/ui/message','../NS_Library_CreateNumberER.js', '../NF Wht/NS_Library_WHT_Client.Transaction', '../NF Impuestos SuiteTax/NS_Library_SuiteTax.Client'],

    function (log,search,url,message,createNumberER,WhtClient, SuiteTaxClient) {

        var name = '';
        var recordType = '';
        var transaccion;
        var myMsg,numberName

        /**
         * Function to be executed after page is initialized.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.mode - The mode in which the record is being accessed (create, copy, or edit)
         *
         * @since 2015.2
         */
        function pageInit(scriptContext) {
           WhtClient.pageInit(scriptContext);
          
            var recordContext = scriptContext.currentRecord;
            var currentUrl = document.location.href;
            var url = new URL(currentUrl);
            var report = url.searchParams.get("custbody_ns_report_type");
            transaccion = recordContext.type;
            var employee = url.searchParams.get("entity");
            var number = url.searchParams.get("custbody_ns_number_er");
            numberName = url.searchParams.get("numberName");
            if(report !== null && employee !== null && number !== null){
                recordContext.setValue({
                    fieldId: 'entity',
                    value: employee
                });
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
            name = currentRecord.getValue('entity');
            recordType = currentRecord.getValue('custbody_ns_report_type');
            var currentUrl = document.location.href;
            var url = new URL(currentUrl);
            var number = url.searchParams.get("custbody_ns_number_er");
            var numbertext = url.searchParams.get("numberName");
            var fieldId = scriptContext.fieldId;
            if (fieldId == 'custbody_ns_report_type'){
                if( number !== null){
                    currentRecord.setValue({
                        fieldId: 'custbody_ns_number_er',
                        value: number
                    });
                }
            }
        }

        function NumberER(scriptContext) {
            createNumberER.RunSuiteletCreateNumber(name,recordType,transaccion);
        }
  
  function saveRecord(scriptContext){
     WhtClient.saveExpenseReport(scriptContext);
    if (SuiteTaxClient.isSuiteTaxExpense(scriptContext)){
      return SuiteTaxClient.isThereTaxDetails(scriptContext);
    }
     
    return true;
  }
      function postSourcing(scriptContext) {
         if (SuiteTaxClient.isSuiteTaxExpense(scriptContext)){
      SuiteTaxClient.postSourcingExpenseReportSuiteTax(scriptContext);
    }
        
        return true;
      }

      function executeTaxDetails() {
      SuiteTaxClient.executeExpenseReportSuiteTax();
        }

        return {
            pageInit: pageInit,
            buttonfxn: NumberER,
            fieldChanged:fieldChanged,
          saveRecord : saveRecord,
          executeTaxDetails : executeTaxDetails,
          postSourcing : postSourcing
        };

    });