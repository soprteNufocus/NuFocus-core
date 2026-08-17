/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 */
define(['N/record', 'N/log', 'N/ui/serverWidget', 'N/task', 'N/search'],
    function(record, log, serverWidget, task, search) {
		
        function beforeLoadDetraccion(context) {
            
			var currentRecord = context.newRecord;
			var subsidiary = currentRecord.getValue({
				fieldId: 'subsidiary'
			});

			if (validarFeature(subsidiary, 7)) {

				var formContext = context.form;				
				var notesField = formContext.getField({
					id: 'custbody_ns_pe_detrac'
				});

				if(notesField.defaultValue=='T'){
					formContext.addButton({
						id : 'custpage_btnProcesaDetr',
						label : 'Procesa Detracción',
						functionName : 'iniciaProcesoDetraccion'
					});
					formContext.clientScriptModulePath = './NS_Client_Detracciones_Journal.js';
				}
			}
        }

		function validarFeature(subsidiary, idFeature) {

			try {
		
			  if (subsidiary == null || subsidiary == '')
				return false;
				
			  var filtros = new Array();
			  filtros[0] = search.createFilter({
				name: 'isinactive',
				operator: 'is',
				values: ['F']
			  });
			  filtros[1] = search.createFilter({
				name: 'internalid',
				operator: 'is',
				values: idFeature
			  });
			  filtros[2] = search.createFilter({
				name: 'custrecord_ns_feature_subsidiary',
				operator: 'anyof',
				values: subsidiary
			  });
			  var searchFeatures = search.create({
				type: "customrecord_ns_features",
				filters: filtros,
				columns: ['internalid']
			  });
			  resultSearchFeatures = searchFeatures.run().getRange({
				start: 0,
				end: 10
			  });
			  if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {
				return true;
			  }
		
			} catch (e) {
			  log.error('NS - Error - validarFeature', e);
			}
		
			return false;
		}

        return {
            beforeLoad: beforeLoadDetraccion
        };
    });