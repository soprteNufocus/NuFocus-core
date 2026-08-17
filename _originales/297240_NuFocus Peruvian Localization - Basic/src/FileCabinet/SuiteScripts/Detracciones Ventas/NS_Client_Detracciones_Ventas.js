/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/error'],
    function(error) {
		function fieldChanged(context) {
            var fieldNameD = context.fieldId;
        }
		function showAllFields(){
			var elementFieldAcc = document.getElementById('custpage_field_acc_bank');
			elementFieldAcc.type='NORMAL';
		}
		function cancelarDetraccion(){
			var url = window.location.href;//get the URL of the page
			var params = url.split('&');//separate url and parameters
			window.location.href = params[0] + '&' + params[1]; //'https://5091977.app.netsuite.com/app/site/hosting/scriptlet.nl?script=209&deploy=1'
		}

        function goToLog() {
          var url = window.location.href;//get the URL of the page
          console.log('url',url)
		  var params = url.split('&');//separate url and parameters
	      window.location.href = params[0] + '&' + params[1] +'&custscript_ns_page_stlt_auto_det=3'; //'https://5091977.app.netsuite.com/app/site/hosting/scriptlet.nl?script=209&deploy=1'
        }
		function saveRecord(context) {
            var currentRecord = context.currentRecord;       
			var montoTotal = currentRecord.getValue({
                fieldId: 'custpagetotal'
            });

          if(montoTotal!=undefined){
            montoTotal = getmontoTotal(currentRecord);
            return confirm('¿Estás seguro de realizar el pago de '+montoTotal+' por detracciones?');
            }else{return true;}
		}
      
        function getmontoTotal(currentRecord) {
            var montoTotal = 0;
            var lines = currentRecord.getLineCount({
               sublistId: 'custpage_customsearch_detracciones_sublist'
            });
            for(var i=0;i<lines;i++){
                var seleccionando = currentRecord.getSublistValue({
                   sublistId: 'custpage_customsearch_detracciones_sublist',
                   fieldId: 'chkapply',
                   line: i
               });
               if(seleccionando){
                 var importe = currentRecord.getSublistValue({
                     sublistId: 'custpage_customsearch_detracciones_sublist',
                     fieldId: 'campo11',
                     line: i
                 });
                 montoTotal = montoTotal + parseFloat(importe);
               }
               console.log('seleccionando: '+seleccionando)
            }
          return montoTotal.toFixed(2);
        }
       
		return {
			saveRecord: saveRecord,
            fieldChanged: fieldChanged,
			showAllFields: showAllFields,
			cancelarDetraccion : cancelarDetraccion,
            goToLog:goToLog
        
		};
	}
);