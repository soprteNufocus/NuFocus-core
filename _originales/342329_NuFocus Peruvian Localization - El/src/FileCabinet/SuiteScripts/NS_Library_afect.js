/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['N/search', 'N/record', 'N/runtime', 'N/log'],

    function (search, record, runtime, log) {

        function RunLibraryAfect(scriptContext) {
            try {
                var currentRecord = scriptContext.newRecord
                var sublistId = currentRecord.getSublist('item')
                var isSuiteTax = runtime.isFeatureInEffect({
                    feature: 'tax_overhauling'
                });
                var scriptObj = runtime.getCurrentScript();
                var Data_Afect = GetRecordAfectIGV();
                var lines = currentRecord.getLineCount({sublistId: 'item'});
                var subsidiary = currentRecord.getValue({
                            fieldId: 'subsidiary'
                        });
                log.error('Remaining governance units antes: ' + scriptObj.getRemainingUsage());
                if (validarFeature(subsidiary, 7)) {
                for (var i = 0; i < lines; i++) {
                    //if (sublistId == 'item') {
                    var selected_taxcode = currentRecord.getSublistValue({
                        sublistId: 'item',
                        fieldId: isSuiteTax ? 'custcol_ns_ln_impuesto_st' : 'taxcode',
                        line: i
                    });

                    if (selected_taxcode != null && selected_taxcode != '') {
                            var afec_igv = currentRecord.getSublistValue({
                                sublistId: 'item',
                                fieldId: 'custcol_ns_afec_igv',
                                line: i
                            });
                            
                            log.error('Remaining governance units antes: ' + scriptObj.getRemainingUsage());
                            log.error('afec_igv','Afectacion: ' + afec_igv + ' Linea: ' + i)
                            

                            if (afec_igv == '' || afec_igv == null) {

                                var selected_taxcode = currentRecord.getSublistValue({
                                    sublistId: 'item',
                                    fieldId: isSuiteTax ? 'custcol_ns_ln_impuesto_st' : 'taxcode',
                                    line: i
                                });
                                log.error('selected_taxcode',selected_taxcode);
                                log.error('Data_Afect',Data_Afect);
                                var Result_Final = GetAfectFinal(selected_taxcode,Data_Afect);
                                log.error('Result_Final',Result_Final);
                                
                                currentRecord.setSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'custcol_ns_taxcode_id',
                                    line: i,
                                    value: selected_taxcode,
                                    forceSyncSourcing: true
                                    
                                });
                                if (Result_Final != '-1') {
                                  currentRecord.setSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_ns_afec_igv',
                                        line: i,
                                        value: Result_Final,
                                        forceSyncSourcing: true
                                    });
                                }
                                
                                }
                            
                        
                    }
                }
                }

                
                return {error: false, message: ''}
            } catch (err) {
                return {error: true, message: "Error [ lineInit ] " + err}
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

        function GetRecordAfectIGV() {
          var busqFilter = '';
          var ArrayResult = [];
          busqFilter = ["custrecord_ns_pe_default", "is", true]
          var busqAfect = search.create({
                          type: 'customrecord_ns_afec_igv',
                          columns: [{
                                        name: 'internalid',
                                        sort: search.Sort.ASC
                                    }, 'custrecord_ns_fel_impuesto','custrecord_ns_fel_tax_code'],
                          filters: busqFilter
                                });
           var resultAfect = busqAfect.run().getRange(0, 100);
           if (resultAfect != null && resultAfect.length != 0) {
             for (var i = 0; i < resultAfect.length; i++) {
               var row = resultAfect[i].columns;
               var ID_Afect = resultAfect[i].getValue(row[0]);
               var ID_Impuesto = resultAfect[i].getValue(row[1]);
               var ID_TaxCode =resultAfect[i].getValue(row[2]);
               ArrayResult.push([ID_Afect,ID_Impuesto,ID_TaxCode])
             }
            }
          return ArrayResult;
        }

        function GetAfectFinal (selected_taxcode, Data_Afect){
        var isSuiteTax = runtime.isFeatureInEffect({
                    feature: 'tax_overhauling'
                });
        if (Data_Afect != null){
          for (var i = 0; i < Data_Afect.length; i++) {
            if (isSuiteTax) {
               if (Data_Afect[i][1] === selected_taxcode) {
                return Data_Afect[i][0]; // Retorna Descripcion de Item
                }
             } else {
                 if (Data_Afect[i][2] === selected_taxcode) {
                return Data_Afect[i][0]; // Retorna Descripcion de Item
                }
              }
            }
        }
         return '-1'; // Retorna -1 si el elemento no se encuentra en el arreglo
      }


        return {
            RunLibraryAfect: RunLibraryAfect
        }
    });