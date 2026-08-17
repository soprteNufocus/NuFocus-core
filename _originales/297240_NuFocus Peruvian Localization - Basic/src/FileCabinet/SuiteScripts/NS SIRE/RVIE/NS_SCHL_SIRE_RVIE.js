/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
 define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format"],
 function (search, record, email, runtime, log, file, task, config, format) {
     var periodStartDate;

     function execute(context) {
         var featureSubsidiary = runtime.isFeatureInEffect({
             feature: "SUBSIDIARIES"
         });

         var configpage = config.load({
             type: config.Type.COMPANY_INFORMATION
         });
         /*if (context.type >== context.InvocationType.ON_DEMAND){
             return;
         }*/
         var scriptObj = runtime.getCurrentScript();
         var filterSubsidiary = scriptObj.getParameter({
             name: 'custscript_ns_subsidiary'
         }); 
          var filterPostingPeriod = scriptObj.getParameter({
              name: 'custscript_ns_period'
          }); //112;
          //2;
          var filterFormat = scriptObj.getParameter({
              name: 'custscript_ns_formato'
          });
          var filterPage = scriptObj.getParameter({
             name: 'custscript_ns_page'
         });
         filterPage = parseInt(filterPage, 10);
         var filterArchivosGen = scriptObj.getParameter({
             name: 'custscript_ns_archivosgen'
         });
         var incluirDocs = scriptObj.getParameter({
             name: 'custscript_ns_incluir_regven'
         });
         var fileIdLog = scriptObj.getParameter({
             name: 'custscript_ns_log'
         });
         var anexo = scriptObj.getParameter({
             name: 'custscript_ns_selectRVIEAnexo'
         });
         var filterPage2 = scriptObj.getParameter({
             name: 'custscript_ns_page2'
         }); //2;
         filterPage2 = parseInt(filterPage2, 10);
         var json = {
             "filterPostingPeriod": filterPostingPeriod,
             "filterSubsidiary": filterSubsidiary,
             "filterPage": filterPage,
             "filterPage2": filterPage2,
             "filterArchivosGen": filterArchivosGen,
             "filterFormat": filterFormat,
             "fileIdLog": fileIdLog,
             "incluirDocs": incluirDocs,
             "anexo": anexo
         }
         log.error("json", json);

         log.error('incluirDocs', incluirDocs);
         log.debug('SIRE ANEXO: ', anexo);
         var recordIdAux = null;
         if (fileIdLog == null || fileIdLog == '') {

             var customRecordAux = record.create({
                 type: 'customrecord_ns_custrec_gen_logs',
                 isDynamic: true
             });
             if (featureSubsidiary || featureSubsidiary == 'T') {
                 var nameDataAux = {
                     custrecord_ns_subsidiary_log: filterSubsidiary,
                     custrecord_ns_periodo_log: filterPostingPeriod,
                     custrecord_ns_report_log: "Procesando...",
                     custrecord_ns_status_log: "Procesando...",
                     custrecord_ns_file_cabinet_log: "",
                     custrecord_ns_book_log: "SIRE - Registro de Ventas - Anexo " + anexo
                 };
             } else {
                 var nameDataAux = {
                     custrecord_ns_periodo_log: filterPostingPeriod,
                     custrecord_ns_report_log: "Procesando...",
                     custrecord_ns_status_log: "Procesando...",
                     custrecord_ns_file_cabinet_log: "",
                     custrecord_ns_book_log: "SIRE - Registro de Ventas - Anexo " + anexo
                 };
             }
             for (var key in nameDataAux) {
                 if (nameDataAux.hasOwnProperty(key)) {
                     customRecordAux.setValue({
                         fieldId: key,
                         value: nameDataAux[key]
                     });
                 }
             }
             recordIdAux = customRecordAux.save({
                 enableSourcing: false,
                 ignoreMandatoryFields: false
             });

         } else {
             recordIdAux = fileIdLog;
         }


         var tipoFormato = file.Type.PLAINTEXT;
         var terminacionFile = '.txt'
         var cambiaCSV = false;
         if (filterFormat == 'CSV') {
             tipoFormato = file.Type.CSV;
             terminacionFile = '.csv';
             cambiaCSV = true;
         }
         var corteRegistros = 25;
         var suitetaxFeature = runtime.isFeatureInEffect({
            feature: "TAX_OVERHAULING"
        });
         if (featureSubsidiary || featureSubsidiary == 'T') {
            if(suitetaxFeature){
            var subLookup = search.lookupFields({
                type: search.Type.SUBSIDIARY,
                id: filterSubsidiary,
                columns: ['taxregistrationnumber']
            });

            var fedIdNumb = subLookup.taxregistrationnumber; 
          }else {
            var subLookup = search.lookupFields({
                type: search.Type.SUBSIDIARY,
                id: filterSubsidiary,
                columns: ['taxidnum']
            });
            var fedIdNumb = subLookup.taxidnum;
          }
        } else {
            var fedIdNumb = configpage.getValue('employerid');
        }
         /*
         if (featureSubsidiary || featureSubsidiary == 'T') {
             var subLookup = search.lookupFields({
                 type: search.Type.SUBSIDIARY,
                 id: filterSubsidiary,
                 columns: ['taxidnum']
             });
             var fedIdNumb = subLookup.taxidnum;
         } else {
             var fedIdNumb = configpage.getValue('employerid');
         }
         */

         var perLookup = search.lookupFields({
             type: search.Type.ACCOUNTING_PERIOD,
             id: filterPostingPeriod,
             columns: ['periodname', 'startdate']
         });

         periodStartDate = perLookup.startdate;

         var fileCabinetId = scriptObj.getParameter({
             name: 'custscript_ns_filecabinet_id'
         }); //223
         var tieneInfo = 0;
         try {
             log.debug({
                 title: 'myObj',
                 details: 'INICIANDO SCHEDULED VENTAS ' + fedIdNumb
             });
             var indexesForCustomerData = getIndexesForCustomerData();
             log.error("indexesForCustomerData", indexesForCustomerData);

             var enviromentIdsJson = getLegacyOrSuiteTaxSearchIds();
             log.error("enviromentIdsJson", enviromentIdsJson);
             var searchId = enviromentIdsJson.registroVentaSearch;
             var searchId2 = enviromentIdsJson.registroVentaTTGSearch;
             //var cuentaRegistro = 0 ;
             var searchLoad = search.load({
                 id: searchId
             });
             var filters = searchLoad.filters; //reference Search.filters object to a new variable
             var filterOne = search.createFilter({ //create new filter
                 name: 'postingperiod',
                 operator: search.Operator.ANYOF,
                 values: filterPostingPeriod
             });
             filters.push(filterOne); //add the filter using .push() method

             if (featureSubsidiary || featureSubsidiary == 'T') {
                 var filterTwo = search.createFilter({ //create new filter
                     name: 'subsidiary',
                     operator: search.Operator.ANYOF,
                     values: filterSubsidiary
                 });
                 filters.push(filterTwo); //add the filter using .push() method

                 var filterThree = search.createFilter({ //create new filter
                     name: 'formulatext',
                     formula: '{subsidiary.country}',
                     operator: search.Operator.STARTSWITH,
                     values: 'PE'
                 });
                 filters.push(filterThree); //add the filter using .push() method
             }
             if (featureSubsidiary == false) {
                 var company = config.load({ type: config.Type.COMPANY_INFORMATION });
                 var subsidiary = record.load({ type: record.Type.SUBSIDIARY, id: filterSubsidiary });
                      var namecom = company.getValue('legalname');
                      //fedIdNumb = subsidiary.getValue('employerid');
                      company = null;
                      subsidi = namecom;
                    } else {
                      if (filterSubsidiary != null && filterSubsidiary != '') {
                        subsidiary = record.load({ type: record.Type.SUBSIDIARY, id: filterSubsidiary });
                        subsidi = subsidiary.getValue('legalname');
                        currencyId= subsidiary.getValue('currency');
                        //fedIdNumb = subsidiary.getValue('federalidnumber');
                      }
                    }
             var stringContentReport = '';
             var folderReportGenerated = fileCabinetId;
             //searchLoad.columns[0]
             //var searchResult = mySearch.run().getRange({start: 0,end: 100});

             var result = searchLoad.run().getRange({
                 start: filterPage * 1000,
                 end: filterPage * 1000 + 1000
             }); //.each(function(result) {
             var i = 0;
             
             for (i; i < result.length; i++) {
                //log.debug('search1 - Nro Fila', i);
              tieneInfo = '1';
              columns = result[i].columns;
              var campoRegistro00 = result[i].getValue(columns[0]);
              var campoRegistro01 = fedIdNumb;
              var campoRegistro02 = subsidi;
              var campoRegistro03 = retornaPeriodoStringShort(periodStartDate);
              var periodoRegistro = retornaPeriodoString(periodStartDate);
              var campoRegistro04 = '';
              var campoRegistro05 = result[i].getValue(columns[4]);
              //FECHA DE EMISION
              if (campoRegistro05 == '- None -') {
                  campoRegistro05 = '';
              }
              
              var campoRegistro06 = result[i].getValue(columns[5]);
              var campoRegistro07 = result[i].getValue(columns[6]);
              if (campoRegistro06 == '- None -') {
                 campoRegistro06 = '';
             } else if (campoRegistro07 != '14'){
                campoRegistro06 = '';
             } 
              //var campoRegistro07 = result[i].getValue(columns[6]);
              if (campoRegistro07 == '- None -') {
                  campoRegistro07 = '';
              }
              var campoRegistro08 = result[i].getValue(columns[7]);
              if (campoRegistro08 == '- None -') {
                  campoRegistro08 = '';
              } 
              var campoRegistro09 = result[i].getValue(columns[8]);
              if (campoRegistro09 == '- None -') {
                  campoRegistro09 = '';
              } else {
                 campoRegistro09 = Number(campoRegistro09);
              }
               
              //var campoRegistro10 = result[i].getValue(columns[indexesForCustomerData.tipoDocumentoIdentidad]);
              //var campoRegistro11 = result[i].getValue(columns[indexesForCustomerData.numeroRuc]);
              //var campoRegistro12 = result[i].getValue(columns[indexesForCustomerData.nombreCompleto]);

             // var campoRegistro11 = result[i].getValue(columns[indexesForCustomerData.tipoDocumentoIdentidad]);
              var campoRegistro10 = result[i].getValue(columns[9]);
              if (campoRegistro10 == '- None -') {
                 campoRegistro10 = '';
             }
             
              var campoRegistro12 = result[i].getValue(columns[indexesForCustomerData.numeroRuc]);
              if (campoRegistro12 == '- None -') {
                 campoRegistro12 = '';
             } else {
               campoRegistro12 = campoRegistro12.replace(/[./-]/g, '');
             }
              var campoRegistro13 = result[i].getValue(columns[indexesForCustomerData.nombreCompleto]);
              var campoRegistro13real = result[i].getValue(columns[13]);
              if (campoRegistro13real == '.00') {
                 campoRegistro13real = '0.00';
             }
             // valor facturado de la exportacion
             var campoRegistro14 = '';
             var campoRegistro14A = result[i].getValue(searchLoad.columns[20]);
               if (campoRegistro14A == '.00') {
                  campoRegistro14A = '0.00';
              }
              var campoRegistro14B = result[i].getValue(searchLoad.columns[47]);
              if (campoRegistro14B == '.00') {
                  campoRegistro14B = '0.00';
              }
              campoRegistro14 = parseFloat(campoRegistro14A) + parseFloat(campoRegistro14B);
              if (campoRegistro14 == 0) {
                  campoRegistro14 = '0.00';
              } else {
                  campoRegistro14 = parseFloat(campoRegistro14).toFixed(2);
              }

               //TIPO DE DOCUMENTO
               var campoRegistro11 = result[i].getValue(columns[indexesForCustomerData.tipoDocumentoIdentidad]);
               if(campoRegistro11 == '0'){
                 campoRegistro11 = 'B';
               }
                

            //Base imponible de la operacion gravada
            var campoRegistro15 = '';
             var campoRegistro15A = result[i].getValue(searchLoad.columns[13]);
             var campoRegistro15B = result[i].getValue(searchLoad.columns[16]);
             var campoRegistro15C = result[i].getValue(searchLoad.columns[17]);
             var campoRegistro15D = result[i].getValue(searchLoad.columns[19]);
             campoRegistro15 = parseFloat(campoRegistro15A) + parseFloat(campoRegistro15B) + parseFloat(campoRegistro15C) + parseFloat(campoRegistro15D);
             if (campoRegistro15 == 0) {
                 campoRegistro15 = '0.00';
             } else {
                 campoRegistro15 = parseFloat(campoRegistro15).toFixed(2);
             }
             // SE DESCUENTA LA BASE IMPOSIBLE POR VALIDACION SIRE
             var campoRegistro16A = result[i].getValue(columns[45]);
               if (campoRegistro07 == '01' || campoRegistro07 == '03' || campoRegistro07 == '08'){
                 campoRegistro15 = parseFloat(campoRegistro15) + parseFloat(campoRegistro16A);
                 campoRegistro15 = parseFloat(campoRegistro15).toFixed(2);
               } else {
                 campoRegistro15 = parseFloat(campoRegistro15).toFixed(2);
               }

             //16 - DSCTO DE LA BASE IMPONIBLE
            var campoRegistro16 = '0.00'
            if (campoRegistro07 == '07'){
                campoRegistro16 = result[i].getValue(columns[45]);
             if (campoRegistro16 == '.00') {
                campoRegistro16 = '0.00';
             }
            } 
               
             
            //
             var campoRegistro17 = result[i].getValue(columns[16]);
             if (campoRegistro17.match(/\.\d{2}$/)){
                campoRegistro17 = campoRegistro17.replace(',', '');
            }
            
            if (campoRegistro17 == '.00') {
                campoRegistro17 = '0.00';
            }

             // COLUMNA 17 IGV
             var igv = result[i].getValue(columns[25]);
             if (igv == '.00') {
                 igv = '0.00';
             }

               // SE DESCUENTA EL IGV POR VALIDACION SIRE
             var campoRegistro18A = result[i].getValue(columns[46]);
               if (campoRegistro07 == '01' || campoRegistro07 == '03' || campoRegistro07 == '08'){
                 igv = parseFloat(igv) + parseFloat(campoRegistro18A);
                 igv = parseFloat(igv).toFixed(2);
               } else {
                 igv = parseFloat(igv).toFixed(2);
               }
               
            //18 - DSCTO IGV
               var campoRegistro18 = '0.00';
               if (campoRegistro07 == '07'){
                  var campoRegistro18 = result[i].getValue(columns[46]);
                    if (campoRegistro18.match(/\.\d{2}$/)){
                        campoRegistro18 = campoRegistro18.replace(',', '');
                        }
                    if (campoRegistro18 == '.00') {
                       campoRegistro18 = '0.00';
                       }
               } 
             
             //19 - IMPORTE EXONERADA
              var campoRegistro19A = result[i].getValue(searchLoad.columns[14]);
              var campoRegistro19B = result[i].getValue(searchLoad.columns[44]);
              campoRegistro19 = parseFloat(campoRegistro19A) + parseFloat(campoRegistro19B);
                    if (campoRegistro19 == 0) {
                        campoRegistro19 = '0.00';
                    } else {
                        campoRegistro19 = parseFloat(campoRegistro19).toFixed(2);
                    }
              /*var campoRegistro19 = result[i].getValue(columns[18]);
              if (campoRegistro19.match(/\.\d{2}$/)){
                 campoRegistro19 = campoRegistro19.replace(',', '');
             }
             if (campoRegistro19 == '.00') {
                 campoRegistro19 = '0.00';
             }*/
             //20 - IMPORTE INAFECTA
              /*var campoRegistro20 = result[i].getValue(columns[19]);
              if (campoRegistro20.match(/\.\d{2}$/)){
                 campoRegistro20 = campoRegistro20.replace(',', '');
             }
             if (campoRegistro20 == '.00') {
                 campoRegistro20 = '0.00';
             }*/
            var campoRegistro20 = '';
                    var campoRegistro20A = result[i].getValue(searchLoad.columns[23]);
                    var campoRegistro20B = result[i].getValue(searchLoad.columns[48]);
                    campoRegistro20 = parseFloat(campoRegistro20A) + parseFloat(campoRegistro20B);
                    if (campoRegistro20 == 0) {
                        campoRegistro20 = '0.00';
                    } else {
                        campoRegistro20 = parseFloat(campoRegistro20).toFixed(2);
                    }
               
             //21 - ISC
              var campoRegistro21 = result[i].getValue(columns[20]);
              if (campoRegistro21.match(/\.\d{2}$/)){
                 campoRegistro21 = campoRegistro21.replace(',', '');
             }
             if (campoRegistro21 == '.00') {
                 campoRegistro21 = '0.00';
             }
             //22 - BASE IMPO. OPE. GRAVADA
              var campoRegistro22 = result[i].getValue(columns[21]);
              if (campoRegistro22.match(/\.\d{2}$/)){
                 campoRegistro22 = campoRegistro22.replace(',', '');
             }
             if (campoRegistro22 == '.00') {
                 campoRegistro22 = '0.00';
             }
              var campoRegistro225= result[i].getValue(columns[49]);
              if (campoRegistro225 == '.00') {
                 campoRegistro225 = '0.00';
             }
             //23 - IMP. ARROZ PILADO
              var campoRegistro23 = result[i].getValue(columns[22]);
              if (campoRegistro23.match(/\.\d{2}$/)){
                 campoRegistro23 = campoRegistro23.replace(',', '');
             }
             if (campoRegistro23 == '.00') {
                 campoRegistro23 = '0.00';
             }
             //24 - ICBPER
              var campoRegistro24 = result[i].getValue(columns[48]);
              if (campoRegistro24.match(/\.\d{2}$/)){
                 campoRegistro24 = campoRegistro24.replace(',', '');
             }
             if (campoRegistro24 == '.00') {
                 campoRegistro24 = '0.00';
             }
             //campoRegistro24='0.00';
             //25 - OTROS TRIBUTOS
             // var campoRegistro25 = result[i].getValue(columns[24]);
           /*    var campoRegistro25 = result[i].getValue(columns[53]);
              if (campoRegistro25.match(/\.\d{2}$/)){
                 campoRegistro25 = campoRegistro25.replace(',', '');
             }
             if (campoRegistro25 == '.00') {
                 campoRegistro25 = '0.00';
             }*/
             var campoRegistro25 = result[i].getValue(columns[53]);
                    var campoRegistro25;

                    // Si viene nulo, vacío o "- None -" → 0.00
                    if (!campoRegistro25 || campoRegistro25 == '- None -') {
                        campoRegistro25 = '0.00';
                    } else {
                        // Convertir a string y limpiar
                        campoRegistro25 = String(campoRegistro25);
                        // Quitar espacios
                        campoRegistro25 = campoRegistro25.replace(/^\s+|\s+$/g, '');
                        // Quitar comas de miles
                        campoRegistro25 = campoRegistro25.replace(/,/g, '');

                        // Convertir a número
                        var num25 = parseFloat(campoRegistro25);

                        if (isNaN(num25)) {
                            // Si por alguna razón no es numérico, lo dejamos en 0.00
                            campoRegistro25 = '0.00';
                        } else {
                            // Siempre con dos decimales y con el 0 adelante si es menor a 1
                            campoRegistro25 = num25.toFixed(2); // ejemplo: .7 → 0.70
                        }
                    }
               
             //26 - IMPORTE TOTAL
              var campoRegistro26 = result[i].getValue(columns[27]);
              if (campoRegistro26.match(/\.\d{2}$/)){
                 campoRegistro26 = campoRegistro26.replace(',', '');
                 campoRegistro26 = parseFloat(campoRegistro26).toFixed(2);
             }
             if (campoRegistro26 == '.00') {
                 campoRegistro26 = '0.00';
             }
             //27 - CODIGO MONEDA
              var campoRegistro27 = result[i].getValue(columns[28]);
              var campoRegistro28 = '';
              if (campoRegistro27 != 'PEN'){
                campoRegistro28 = result[i].getValue(columns[29]);
                 campoRegistro28 = campoRegistro28.replace(' ', '');
              } 
              var campoRegistro29 = result[i].getValue(columns[30]);
              if (campoRegistro29 == '- None -') {
                 campoRegistro29 = '';
             }
             /*if (campoRegistro29!='')
             {
                campoRegistro29=formatDate(campoRegistro29);
             }*/


             //campoRegistro29 = campoRegistro29.split("/").reverse().join("-");
              var campoRegistro30 = result[i].getValue(columns[31]);
              if (campoRegistro30 == '- None -') {
                 campoRegistro30 = '';
             }
              var campoRegistro31 = result[i].getValue(columns[32]);
              if (campoRegistro31 == '- None -') {
                  campoRegistro31 = '';
              }
              var campoRegistro32 = result[i].getValue(columns[33]);
              if (campoRegistro32 == '- None -') {
                  campoRegistro32 = '';
              } else {
                 campoRegistro32 = Number(campoRegistro32);
              }
              var campoRegistro33 = result[i].getValue(columns[34]);
              if (campoRegistro33 == '- None -') {
                  campoRegistro33 = '';
              }
              var campoRegistro34 = result[i].getValue(columns[35]);
              if (campoRegistro34 == '- None -') {
                 campoRegistro34 = '';
              }
              var campoRegistro35 = result[i].getValue(columns[36]);
              if (campoRegistro35 == '- None -') {
                 campoRegistro35 = '';
              }
              var campoRegistro36 = result[i].getValue(columns[34]);
              if (campoRegistro36 == '- None -') {
                 campoRegistro36 = '';
              }
              var campoRegistro37 = result[i].getValue(columns[34]);
              if (campoRegistro37 == '- None -') {
                 campoRegistro37 = '';
              }
              var campoRegistro38 = result[i].getValue(columns[34]);
              if (campoRegistro38 == '- None -') {
                 campoRegistro38 = '';
              }
              var campoRegistro39 = result[i].getValue(columns[34]);
              if (campoRegistro39 == '- None -') {
                 campoRegistro39 = '';
              }
              var campoRegistro40 = result[i].getValue(columns[34]);
              if (campoRegistro40 == '- None -') {
                 campoRegistro40 = '';
              }

              /*var campoRegistro41 = result[i].getValue(columns[41]);
              var campoRegistro42 = result[i].getValue(columns[42]);
              var campoRegistro43 = result[i].getValue(columns[43]);
              var campoRegistro44 = result[i].getValue(columns[44]);
              var campoRegistro45 = result[i].getValue(columns[45]);
              var campoRegistro46 = result[i].getValue(columns[46]);
              var campoRegistro47 = result[i].getValue(columns[47]);
              var campoRegistro48 = result[i].getValue(columns[48]);

              //20 X-PE - 47 Descuento X-PE
              var campoRegistro13 = parseFloat(campoRegistro20) - parseFloat(campoRegistro47);
              campoRegistro13 = parseFloat(campoRegistro13).toFixed(2);

              //Sumatoria de Columnas 13 S-PE + 16 SNop-PE + 17 SNoc-PE + 19 INoc-PE
              var campoRegistro14 = parseFloat(campoRegistro13) + parseFloat(campoRegistro16) + parseFloat(campoRegistro17) + parseFloat(campoRegistro19);
              campoRegistro14 = parseFloat(campoRegistro14).toFixed(2);

              var campoRegistro15 = parseFloat(campoRegistro45);
              campoRegistro15 = parseFloat(campoRegistro14).toFixed(2);

              var campoRegistro16 = parseFloat(campoRegistro25);
              campoRegistro16 = parseFloat(campoRegistro16).toFixed(2);

              var campoRegistro17 = parseFloat(campoRegistro46);
              campoRegistro17 = parseFloat(campoRegistro17).toFixed(2);

              //14 E-PE - 44 Descuento exonerada
              var campoRegistro18 = parseFloat(campoRegistro14) - parseFloat(campoRegistro44);
              campoRegistro18 = parseFloat(campoRegistro18).toFixed(2);

              //23 Inaf-PE - 48 Descuento Inaf-PE
              var campoRegistro19 = parseFloat(campoRegistro23) - parseFloat(campoRegistro48);
              campoRegistro19 = parseFloat(campoRegistro19).toFixed(2);

              var campoRegistro20 = parseFloat('0');
              var campoRegistro21 = parseFloat('0');
              var campoRegistro22 = parseFloat('0');

              var campoRegistro23 = parseFloat(campoRegistro24);
              campoRegistro23 = parseFloat(campoRegistro23).toFixed(2);

              var campoRegistro24 = parseFloat(campoRegistro27);
              campoRegistro24 = parseFloat(campoRegistro24).toFixed(2);

              var campoFinal = '1'*/

              switch(anexo)
              {
                 case "2":
                     stringContentReport =
                     stringContentReport +
                     campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                     campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                     campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                     campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                     campoRegistro16 + '|' + igv + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                     campoRegistro20 + '|' + '0.00' + '|' + campoRegistro22 + '|' + campoRegistro23 + '|' +
                     campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' +
                     campoRegistro30 + '|' + campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|' +
                     '' + '|' + '' + '|' + '' + '|' + '' + '|' + '' + '|' + '' + '|' + '' + '|\n';
                     break;
                 case "3":
                     stringContentReport =
                     stringContentReport +
                     campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                     campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                     campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                     campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                     campoRegistro16 + '|' + igv + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                     campoRegistro20 + '|' + '0.00' + '|' + campoRegistro22 + '|' + campoRegistro23 + '|' +
                     campoRegistro225 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' +
                     campoRegistro30 + '|' + campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|\n';
                     break;
                 case "4":
                     stringContentReport =
                     stringContentReport +
                     campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                     campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                     campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                     campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                     campoRegistro16 + '|' + igv + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                     campoRegistro20 + '|' + '0.00' + '|' + campoRegistro22 + '|' + campoRegistro23 + '|' +
                     campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' +
                     campoRegistro30 + '|' + campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|\n';
                     break;
                 case "5.1":
                     stringContentReport =
                     stringContentReport +
                     campoRegistro03 + '|' + result[i].getValue(columns[2]) + '|' + result[i].getValue(columns[3]) + '|' +
                     campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                     campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                     campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                     campoRegistro16 + '|' + igv + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                     campoRegistro24 + '|' + '0.00' + '|' + campoRegistro22 + '|' + campoRegistro23 + '|' +
                     campoRegistro20 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' +
                     campoRegistro30 + '|' + campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|' +
                     campoRegistro34 + '|' + campoRegistro35 + '|' + '9' + '|\n';
                     break;
                 case "5.2":
                     stringContentReport =
                     stringContentReport +
                     periodoRegistro + '|' + result[i].getValue(columns[2]) + '|' + result[i].getValue(columns[3]) + '|' +
                     campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                     campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                     campoRegistro12 + '|' + campoRegistro13real + '|' + igv + '|' + campoRegistro225 + '|' +
                     campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' + campoRegistro28 + '|' + 
                     campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro34 + '|' +
                     campoRegistro35 + '|' + '9' + '|\n';
                     break;
              }
             };

             log.error('inicio stringContentReport', stringContentReport);

             // SEGUNDA BÚSQUEDA

             var searchLoad = search.load({
                 id: searchId2
             });
             var filters = searchLoad.filters; //reference Search.filters object to a new variable
             var filterOne = search.createFilter({ //create new filter
                 name: 'postingperiod',
                 operator: search.Operator.ANYOF,
                 values: filterPostingPeriod
             });
             filters.push(filterOne); //add the filter using .push() method

             if (featureSubsidiary || featureSubsidiary == 'T') {
                 var filterTwo = search.createFilter({ //create new filter
                     name: 'subsidiary',
                     operator: search.Operator.ANYOF,
                     values: filterSubsidiary
                 });
                 filters.push(filterTwo); //add the filter using .push() method

                 var filterThree = search.createFilter({ //create new filter
                     name: 'formulatext',
                     formula: '{subsidiary.country}',
                     operator: search.Operator.STARTSWITH,
                     values: 'PE'
                 });
                 filters.push(filterThree); //add the filter using .push() method
             }
             //searchLoad.columns[0]
             //var searchResult = mySearch.run().getRange({start: 0,end: 100});
             var result = searchLoad.run().getRange({
                 start: filterPage2 * 1000,
                 end: filterPage2 * 1000 + 1000
             }); //.each(function(result) {
             var i2 = 0;
             for (i2; i2 < result.length; i2++) {
                 tieneInfo = '1';

              columns = result[i2].columns;
              log.debug('Columnas', columns);
              var campoRegistro00 = result[i2].getValue(columns[0]);
              var campoRegistro01 = fedIdNumb;
              var campoRegistro02 = subsidi;
              var campoRegistro03 = retornaPeriodoStringShort(periodStartDate);;
              var periodoRegistro = retornaPeriodoString(periodStartDate);
              var campoRegistro04 = '';
              var campoRegistro05 = result[i2].getValue(columns[4]);
              if (campoRegistro05 == '- None -') {
                  campoRegistro05 = '';
              }
               var campoRegistro06 = result[i2].getValue(columns[5]);
              var campoRegistro07 = result[i2].getValue(columns[6]);
              if (campoRegistro06 == '- None -') {
                 campoRegistro06 = '';
             } else if (campoRegistro07 != '14'){
                campoRegistro06 = '';
             } 
              //var campoRegistro07 = result[i].getValue(columns[6]);
              if (campoRegistro07 == '- None -') {
                  campoRegistro07 = '';
              }
              var campoRegistro08 = result[i2].getValue(columns[7]);
              if (campoRegistro08 == '- None -') {
                  campoRegistro08 = '';
              }
              var campoRegistro09 = result[i2].getValue(columns[8]);
               if (campoRegistro09 == '- None -') {
                  campoRegistro09 = '';
              } else {
                 campoRegistro09 = Number(campoRegistro09);
              }
              //var campoRegistro10 = result[i2].getValue(columns[indexesForCustomerData.tipoDocumentoIdentidad]);
              //var campoRegistro11 = result[i2].getValue(columns[indexesForCustomerData.numeroRuc]);
              //var campoRegistro12 = result[i2].getValue(columns[indexesForCustomerData.nombreCompleto]);
              var campoRegistro10 = result[i2].getValue(columns[9]);
              if (campoRegistro10 == '- None -') {
                 campoRegistro10 = '';
             }

              //var campoRegistro11 = result[i2].getValue(columns[indexesForCustomerData.tipoDocumentoIdentidad]);
              var campoRegistro12 = result[i2].getValue(columns[indexesForCustomerData.numeroRuc]);
              if (campoRegistro12 == '- None -') {
                 campoRegistro12 = '';
             } else {
               campoRegistro12 = campoRegistro12.replace(/[./-]/g, '');
             }
            
                var campoRegistro13 = result[i2].getValue(columns[indexesForCustomerData.nombreCompleto]);
                var campoRegistro13real = result[i2].getValue(columns[13]);
              //log.debug('SearchId2', searchId2);
             // valor facturado de la exportacion
             var campoRegistro14 = '';
             var campoRegistro14A = result[i2].getValue(searchLoad.columns[20]);
               if (campoRegistro14A == '.00') {
                  campoRegistro14A = '0.00';
              }
               var campoRegistro14B = result[i2].getValue(searchLoad.columns[47]);
               if (campoRegistro14B == '.00') {
                   campoRegistro14B = '0.00';
               }
               campoRegistro14 = parseFloat(campoRegistro14A) + parseFloat(campoRegistro14B);
               if (campoRegistro14 == 0) {
                   campoRegistro14 = '0.00';
               } else {
                   campoRegistro14 = parseFloat(campoRegistro14).toFixed(2);
               }
               //TIPO DE DOCUMENTO
               var campoRegistro11 = result[i2].getValue(columns[indexesForCustomerData.tipoDocumentoIdentidad]);
               if(campoRegistro11 == '0'){
                 campoRegistro11 = 'B';
               }


            //Base imponible de la operacion gravada
            var campoRegistro15 = '';
             var campoRegistro15A = result[i2].getValue(searchLoad.columns[13]);
             var campoRegistro15B = result[i2].getValue(searchLoad.columns[16]);
             var campoRegistro15C = result[i2].getValue(searchLoad.columns[17]);
             var campoRegistro15D = result[i2].getValue(searchLoad.columns[19]);
             campoRegistro15 = parseFloat(campoRegistro15A) + parseFloat(campoRegistro15B) + parseFloat(campoRegistro15C) + parseFloat(campoRegistro15D);
             if (campoRegistro15 == 0) {
                 campoRegistro15 = '0.00';
             } else {
                 campoRegistro15 = parseFloat(campoRegistro15).toFixed(2);
             }

               // SE DESCUENTA LA BASE IMPOSIBLE POR VALIDACION SIRE
             var campoRegistro16A = result[i2].getValue(columns[45]);
               if (campoRegistro07 == '01' || campoRegistro07 == '03' || campoRegistro07 == '08'){
                 campoRegistro15 = parseFloat(campoRegistro15) + parseFloat(campoRegistro16A);
                 campoRegistro15 = parseFloat(campoRegistro15).toFixed(2);
               } else {
                 campoRegistro15 = parseFloat(campoRegistro15).toFixed(2);
               }

             //16 - DSCTO DE LA BASE IMPONIBLE
            var campoRegistro16 = '0.00'
            if (campoRegistro07 == '07'){
                campoRegistro16 = result[i2].getValue(columns[45]);
             if (campoRegistro16 == '.00') {
                campoRegistro16 = '0.00';
             }
            } 
            
             var campoRegistro17 = result[i2].getValue(columns[16]);
             if (campoRegistro17.match(/\.\d{2}$/)){
                campoRegistro17 = campoRegistro17.replace(',', '');
            }
            if (campoRegistro17 == '.00') {
                campoRegistro17 = '0.00';
            }

               // COLUMNA 17 IGV
             var igv = result[i2].getValue(columns[25]);
             if (igv == '.00') {
                 igv = '0.00';
             }

               // SE DESCUENTA EL IGV POR VALIDACION SIRE
             var campoRegistro18A = result[i2].getValue(columns[46]);
               if (campoRegistro07 == '01' || campoRegistro07 == '03' || campoRegistro07 == '08'){
                 igv = parseFloat(igv) + parseFloat(campoRegistro18A);
                 igv = parseFloat(igv).toFixed(2);
               } else {
                 igv = parseFloat(igv).toFixed(2);
               }
               // DESCUENTO IGV
             var campoRegistro18 = '0.00';
               if (campoRegistro07 == '07'){
                  var campoRegistro18 = result[i2].getValue(columns[46]);
                    if (campoRegistro18.match(/\.\d{2}$/)){
                        campoRegistro18 = campoRegistro18.replace(',', '');
                        }
                    if (campoRegistro18 == '.00') {
                       campoRegistro18 = '0.00';
                       }
               } 
               // EXONERADA
                var campoRegistro19A = result[i2].getValue(searchLoad.columns[14]);
              var campoRegistro19B = result[i2].getValue(searchLoad.columns[44]);
              campoRegistro19 = parseFloat(campoRegistro19A) - parseFloat(campoRegistro19B);
                    if (campoRegistro19 == 0) {
                        campoRegistro19 = '0.00';
                    } else {
                        campoRegistro19 = parseFloat(campoRegistro19).toFixed(2);
                    }
             /* var campoRegistro19 = result[i2].getValue(columns[18]);
              if (campoRegistro19.match(/\.\d{2}$/)){
                 campoRegistro19 = campoRegistro19.replace(',', '');
             }
             if (campoRegistro19 == '.00') {
                 campoRegistro19 = '0.00';
             }
             
             var campoRegistro20 = result[i2].getValue(columns[19]);
              if (campoRegistro20.match(/\.\d{2}$/)){
                 campoRegistro20 = campoRegistro20.replace(',', '');
             }
             if (campoRegistro20 == '.00') {
                 campoRegistro20 = '0.00';
             }*/
               //INAFECTA
             var campoRegistro20 = '';
                    var campoRegistro20A = result[i2].getValue(searchLoad.columns[23]);
                    var campoRegistro20B = result[i2].getValue(searchLoad.columns[48]);
                    campoRegistro20 = parseFloat(campoRegistro20A) - parseFloat(campoRegistro20B);
                    if (campoRegistro20 == 0) {
                        campoRegistro20 = '0.00';
                    } else {
                        campoRegistro20 = parseFloat(campoRegistro20).toFixed(2);
                    }
              
              var campoRegistro21 = result[i2].getValue(columns[20]);
              if (campoRegistro21.match(/\.\d{2}$/)){
                 campoRegistro21 = campoRegistro21.replace(',', '');
             }
             if (campoRegistro21 == '.00') {
                 campoRegistro21 = '0.00';
             }
              var campoRegistro22 = result[i2].getValue(columns[21]);
              if (campoRegistro22.match(/\.\d{2}$/)){
                 campoRegistro22 = campoRegistro22.replace(',', '');
             }
             if (campoRegistro22 == '.00') {
                 campoRegistro22 = '0.00';
             }
              var campoRegistro225= result[i2].getValue(columns[49]);
              if (campoRegistro225 == '.00') {
                 campoRegistro225 = '0.00';
             }
              var campoRegistro23 = result[i2].getValue(columns[22]);
              if (campoRegistro23.match(/\.\d{2}$/)){
                 campoRegistro23 = campoRegistro23.replace(',', '');
             }
             if (campoRegistro23 == '.00') {
                 campoRegistro23 = '0.00';
             }
              var campoRegistro24 = result[i2].getValue(columns[48]);
              if (campoRegistro24.match(/\.\d{2}$/)){
                 campoRegistro24 = campoRegistro24.replace(',', '');
             }
             if (campoRegistro24 == '.00') {
                 campoRegistro24 = '0.00';
             }
              //var campoRegistro25 = result[i2].getValue(columns[24]);
             /* var campoRegistro25 = result[i2].getValue(columns[53]);
              if (campoRegistro25.match(/\.\d{2}$/)){
                 campoRegistro25 = campoRegistro25.replace(',', '');
             }
             if (campoRegistro25 == '.00') {
                 campoRegistro25 = '0.00';
             }*/
               var campoRegistro25 = result[i2].getValue(columns[53]);

                    // Si viene nulo, vacío o "- None -" → 0.00
                    if (!campoRegistro25 || campoRegistro25 == '- None -') {
                        campoRegistro25 = '0.00';
                    } else {
                        // Convertir a string y limpiar
                        campoRegistro25 = String(campoRegistro25);
                        // Quitar espacios
                        campoRegistro25 = campoRegistro25.replace(/^\s+|\s+$/g, '');
                        // Quitar comas de miles
                        campoRegistro25 = campoRegistro25.replace(/,/g, '');

                        // Convertir a número
                        var num25 = parseFloat(campoRegistro25);

                        if (isNaN(num25)) {
                            // Si por alguna razón no es numérico, lo dejamos en 0.00
                            campoRegistro25 = '0.00';
                        } else {
                            // Siempre con dos decimales y con el 0 adelante si es menor a 1
                            campoRegistro25 = num25.toFixed(2); // .7 → 0.70
                        }
                    }
             
              var campoRegistro26 = result[i2].getValue(columns[27]);
              if (campoRegistro26.match(/\.\d{2}$/)){
                 campoRegistro26 = campoRegistro26.replace(',', '');
             }
             if (campoRegistro26 == '.00') {
                 campoRegistro26 = '0.00';
             }
              var campoRegistro27 = result[i2].getValue(columns[28]);
              var campoRegistro28 = '';
               if (campoRegistro27 != 'PEN'){
                campoRegistro28 = result[i2].getValue(columns[29]);
                 campoRegistro28 = campoRegistro28.replace(' ', '');
              } 
            /*  var campoRegistro29 = result[i2].getValue(columns[30]);
              if (campoRegistro29 == '- None -') {
                 campoRegistro29 = '';
             }*/
              var valorRegistro29 = result[i2].getValue(columns[30]);
                    var campoRegistro29;

                    // Si viene "- None -" o vacío → lo dejamos vacío
                    if (!valorRegistro29 || valorRegistro29 == '- None -') {
                        campoRegistro29 = '';
                    } else {
                        // Convertir a string y limpiar espacios
                        var textoFecha = String(valorRegistro29);
                        textoFecha = textoFecha.replace(/^\s+|\s+$/g, '');

                        // Caso 1: ya viene en formato dd/mm/aaaa → la dejamos igual
                        if (textoFecha.length === 10 &&
                            textoFecha.charAt(2) === '/' &&
                            textoFecha.charAt(5) === '/') {

                            campoRegistro29 = textoFecha;

                        } else if (textoFecha.length === 10 &&
                            textoFecha.charAt(4) === '-' &&
                            textoFecha.charAt(7) === '-') {

                            // Caso 2: viene en formato aaaa-mm-dd → lo convertimos

                            var partes = textoFecha.split('-'); // ["2025","10","23"]

                            if (partes.length === 3) {
                                var yyyy = partes[0];
                                var mm = partes[1];
                                var dd = partes[2];

                                campoRegistro29 = dd + '/' + mm + '/' + yyyy;
                            } else {
                                // Por seguridad, si algo raro pasa, la dejamos tal cual
                                campoRegistro29 = textoFecha;
                            }

                        } else {
                            // Si viene en otro formato raro, la dejamos tal cual para no reventar
                            campoRegistro29 = textoFecha;
                        }
                    }
             //campoRegistro29 = campoRegistro29.split("/").reverse().join("-");
              var campoRegistro30 = result[i2].getValue(columns[31]);
              if (campoRegistro30 == '- None -') {
                 campoRegistro30 = '';
             }
              var campoRegistro31 = result[i2].getValue(columns[32]);
              if (campoRegistro31 == '- None -') {
                  campoRegistro31 = '';
              }
              var campoRegistro32 = result[i2].getValue(columns[33]);
              if (campoRegistro32 == '- None -') {
                  campoRegistro32 = '';
              }else {
                 campoRegistro32 = Number(campoRegistro32);
              }
               
              var campoRegistro33 = result[i2].getValue(columns[34]);
              if (campoRegistro33 == '- None -') {
                  campoRegistro33 = '';
              }
              var campoRegistro34 = result[i2].getValue(columns[35]);
              if (campoRegistro34 == '- None -') {
                 campoRegistro34 = '';
              }
              var campoRegistro35 = result[i2].getValue(columns[36]);
              if (campoRegistro35 == '- None -') {
                 campoRegistro35 = '';
              }
              var campoRegistro36 = result[i2].getValue(columns[34]);
              if (campoRegistro36 == '- None -') {
                 campoRegistro36 = '';
              }
              var campoRegistro37 = result[i2].getValue(columns[34]);
              if (campoRegistro37 == '- None -') {
                 campoRegistro37 = '';
              }
              var campoRegistro38 = result[i2].getValue(columns[34]);
              if (campoRegistro38 == '- None -') {
                 campoRegistro38 = '';
              }
              var campoRegistro39 = result[i2].getValue(columns[34]);
              if (campoRegistro39 == '- None -') {
                 campoRegistro39 = '';
              }
              var campoRegistro40 = result[i2].getValue(columns[34]);
              if (campoRegistro40 == '- None -') {
                 campoRegistro40 = '';
              }

              /*var campoRegistro41 = result[i2].getValue(columns[41]);
              var campoRegistro42 = result[i2].getValue(columns[42]);
              var campoRegistro43 = result[i2].getValue(columns[43]);
              var campoRegistro44 = result[i2].getValue(columns[44]);
              var campoRegistro45 = result[i2].getValue(columns[45]);
              var campoRegistro46 = result[i2].getValue(columns[46]);
              var campoRegistro47 = result[i2].getValue(columns[47]);
              var campoRegistro48 = result[i2].getValue(columns[48]);

              //20 X-PE - 47 Descuento X-PE
              var campoRegistro13 = parseFloat(campoRegistro20) - parseFloat(campoRegistro47);
              campoRegistro13 = parseFloat(campoRegistro13).toFixed(2);

              //Sumatoria de Columnas 13 S-PE + 16 SNop-PE + 17 SNoc-PE + 19 INoc-PE
              var campoRegistro14 = parseFloat(campoRegistro13) + parseFloat(campoRegistro16) + parseFloat(campoRegistro17) + parseFloat(campoRegistro19);
              campoRegistro14 = parseFloat(campoRegistro14).toFixed(2);

              var campoRegistro15 = parseFloat(campoRegistro45);
              campoRegistro15 = parseFloat(campoRegistro14).toFixed(2);

              var campoRegistro16 = parseFloat(campoRegistro25);
              campoRegistro16 = parseFloat(campoRegistro16).toFixed(2);

              var campoRegistro17 = parseFloat(campoRegistro46);
              campoRegistro17 = parseFloat(campoRegistro17).toFixed(2);

              //14 E-PE - 44 Descuento exonerada
              var campoRegistro18 = parseFloat(campoRegistro14) - parseFloat(campoRegistro44);
              campoRegistro18 = parseFloat(campoRegistro18).toFixed(2);

              //23 Inaf-PE - 48 Descuento Inaf-PE
              var campoRegistro19 = parseFloat(campoRegistro23) - parseFloat(campoRegistro48);
              campoRegistro19 = parseFloat(campoRegistro19).toFixed(2);

              var campoRegistro20 = parseFloat('0');
              var campoRegistro21 = parseFloat('0');
              var campoRegistro22 = parseFloat('0');

              var campoRegistro23 = parseFloat(campoRegistro24);
              campoRegistro23 = parseFloat(campoRegistro23).toFixed(2);

              var campoRegistro24 = parseFloat(campoRegistro27);
              campoRegistro24 = parseFloat(campoRegistro24).toFixed(2);

              var campoFinal = '1'
             */

              switch(anexo)
              {
                 case "2":
                     stringContentReport =
                     stringContentReport +
                     campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                     campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                     campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                     campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                     campoRegistro16 + '|' + igv + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                     campoRegistro20 + '|' + '0.00' + '|' + campoRegistro22 + '|' + campoRegistro23 + '|' +
                     campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' +
                     campoRegistro30 + '|' + campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|' +
                     '' + '|' + '' + '|' + '' + '|' + '' + '|' + '' + '|' + '' + '|' + '' + '|\n';
                     break;
                 case "3":
                     stringContentReport =
                     stringContentReport +
                     campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                     campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                     campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                     campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                     campoRegistro16 + '|' + igv + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                     campoRegistro20 + '|' + '0.00' + '|' + campoRegistro22 + '|' + campoRegistro23 + '|' +
                     campoRegistro225 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' +
                     campoRegistro30 + '|' + campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|\n';
                     break;
                 case "4":
                     stringContentReport =
                     stringContentReport +
                     campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                     campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                     campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                     campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                     campoRegistro16 + '|' + igv + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                     campoRegistro20 + '|' + '0.00' + '|' + campoRegistro22 + '|' + campoRegistro23 + '|' +
                     campoRegistro24 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' +
                     campoRegistro30 + '|' + campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|\n';
                     break;
                 case "5.1":
                     stringContentReport =
                     stringContentReport +
                     campoRegistro03 + '|' + result[i2].getValue(columns[2]) + '|' + result[i2].getValue(columns[3]) + '|' +
                     campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                     campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                     campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                     campoRegistro16 + '|' + igv + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                     campoRegistro24 + '|' + '0.00' + '|' + campoRegistro22 + '|' + campoRegistro23 + '|' +
                     campoRegistro20 + '|' + campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' + campoRegistro28 + '|' + campoRegistro29 + '|' +
                     campoRegistro30 + '|' + campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro33 + '|' +
                     campoRegistro34 + '|' + campoRegistro35 + '|' + '9' + '|\n';
                     break;
                 case "5.2":
                     stringContentReport =
                     stringContentReport +
                     periodoRegistro + '|' + result[i].getValue(columns[2]) + '|' + result[i].getValue(columns[3]) + '|' +
                     campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                     campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                     campoRegistro12 + '|' + campoRegistro13real + '|' + igv + '|' + campoRegistro225 + '|' +
                     campoRegistro25 + '|' + campoRegistro26 + '|' + campoRegistro27 + '|' + campoRegistro28 + '|' + 
                     campoRegistro29 + '|' + campoRegistro30 + '|' + campoRegistro31 + '|' + campoRegistro32 + '|' + campoRegistro34 + '|' +
                     campoRegistro35 + '|' + '9' + '|\n';
                     break;
              }
             
             };
             // FIN SEGUNDA BÚSQUEDA
             var newDate = new Date();
             switch(anexo){
                 case "2":
                 var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '1404000' + '1' + '1' + tieneInfo + '1' +'2_'+ newDate.getTime();;
                     break;
                 case "3":
                 var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '1404000' + '2' + '1' + tieneInfo + '1' +'2_'+ newDate.getTime();;
                     break;
                 case "4":
                 var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '1404000' + '3' + '1' + tieneInfo + '1' + '201_'+ newDate.getTime();;
                     break;
                 case "5.1":
                 var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '1404000' + '4' + '1' + tieneInfo + '1' + '201_'+ newDate.getTime();;
                     break;   
                 case "5.2":
                 var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '1404000' + '5' + '1' + tieneInfo + '1' + '201_'+ newDate.getTime();;
                 break;               
                 }
             if (cambiaCSV) {
                 stringContentReport = stringContentReport.replace(/,/g, '');
                 stringContentReport = stringContentReport.replace(/\|/g, ',');
             }
             var fileObj = file.create({
                 name: nameReportGenerated + terminacionFile,
                 fileType: tipoFormato,
                 contents: stringContentReport,
                 encoding: file.Encoding.UTF8,
                 folder: folderReportGenerated,
                 isOnline: true
             });
             var fileId = fileObj.save();
             log.debug({
                 title: 'myObj',
                 details: 'FINALIZANDO SCHEDULED VENTAS, FILE GENERADO ' + fileId
             });
             if (filterPage == 0) {
                 filterArchivosGen = fileId;
             } else {
                 filterArchivosGen = filterArchivosGen + ';' + fileId;
             }
             if (i == 1000) {
                 log.error('enviar incluirDocs', incluirDocs);
                 var scriptTask = task.create({
                     taskType: task.TaskType.SCHEDULED_SCRIPT,
                     scriptId: 'customscript_ns_sched_sire_rvie',
                     deploymentId: 'customdeploy_ns_sched_sire_rvie',
                     params: {
                         custscript_ns_subsidiary: filterSubsidiary,
                         custscript_ns_period: filterPostingPeriod,
                         custscript_ns_formato: filterFormat,
                         custscript_ns_archivosgen: filterArchivosGen,
                         custscript_ns_log: recordIdAux,
                         custscript_ns_page: filterPage + 1,
                         custscript_ns_page2: filterPage2 + 1,
                         custscript_ns_incluir_regven: incluirDocs,
                         custscript_ns_selectRVIEAnexo: anexo
                     }
                 });
                 var scriptTaskId = scriptTask.submit();
             } else {
                 switch(anexo) {
                     case "2":
                         var cabeceraCSV = 
                         'RUC del Generador,' +
                         'Nombre Generador,' +
                         'Periodo,' +
                         'Código de Anotación de Registro (CAR),' +
                         'Fecha de emision del Comprobante de Pago,' +
                         'Fecha de Vencimiento o Fecha de Pago,' +
                         'Tipo de Comprobante de Pago o Documento,' +
                         'Numero serie del comprobante de pago,' +
                         'Numero del comprobante de pago o documento,' +
                         'Para efectos del registro de tickets o cintas emitidos por maquinas registradoras ,' +
                         'Tipo de Documento de Identidad del cliente,' +
                         'Numero de Documento de Identidad del cliente,' +
                         'Apellidos y nombres denominacion o razon social  del cliente,' +
                         'Valor facturado de la exportacion,' +
                         'Base imponible de la operacion gravada,' +
                         'Descuento de la Base Imponible,' +
                         'Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                         'Descuento del Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                         'Importe total de la operacion exonerada,' +
                         'Importe total de la operacion inafecta ,' +
                         'Impuesto Selectivo al Consumo,' +
                         'Base imponible de la operacion gravada con el Impuesto a las Ventas del Arroz Pilado,' +
                         'Impuesto a las Ventas del Arroz Pilado ,' +
                         'Impuesto al consumo de las bolsas de plastico,' +
                         'Otros conceptos tributos y cargos que no forman parte de la base imponible,' +
                         'Importe total del comprobante de pago,' +
                         'Codigo  de la Moneda,' +
                         'Tipo de cambio,' +
                         'Fecha de emision del comprobante de pago,' +
                         'Tipo del comprobante de pago que se modifica,' +
                         'Numero de serie del comprobante de pago que se modifica,' +
                         'Numero del comprobante de pago que se modifica,' +
                         'Identificacion del Contrato o del proyecto ,' +
                         'Tipo de Nota de Crédito o Débito,' +
                         'Estado del comprobante de pago,' +
                         'Uso interno para SUNAT,' +
                         'Valor Referencial de Operaciones Gratuitas,' +
                         'Tipo de operación,' +
                         'Inconsistencias,' +
                         'Uso interno para SUNAT,\n';
                     break;
                     case "3":
                         var cabeceraCSV = 
                         'RUC del Generador,' +
                         'Nombre Generador,' +
                         'Periodo,' +
                         'Código de Anotación de Registro (CAR),' +
                         'Fecha de emision del Comprobante de Pago,' +
                         'Fecha de Vencimiento o Fecha de Pago,' +
                         'Tipo de Comprobante de Pago o Documento,' +
                         'Numero serie del comprobante de pago,' +
                         'Numero del comprobante de pago o documento,' +
                         'Para efectos del registro de tickets o cintas emitidos por maquinas registradoras ,' +
                         'Tipo de Documento de Identidad del cliente,' +
                         'Numero de Documento de Identidad del cliente,' +
                         'Apellidos y nombres denominacion o razon social  del cliente,' +
                         'Valor facturado de la exportacion,' +
                         'Base imponible de la operacion gravada,' +
                         'Descuento de la Base Imponible,' +
                         'Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                         'Descuento del Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                         'Importe total de la operacion exonerada,' +
                         'Importe total de la operacion inafecta ,' +
                         'Impuesto Selectivo al Consumo,' +
                         'Base imponible de la operacion gravada con el Impuesto a las Ventas del Arroz Pilado,' +
                         'Impuesto a las Ventas del Arroz Pilado ,' +
                         'Impuesto al consumo de las bolsas de plastico,' +
                         'Otros conceptos tributos y cargos que no forman parte de la base imponible,' +
                         'Importe total del comprobante de pago,' +
                         'Codigo  de la Moneda,' +
                         'Tipo de cambio,' +
                         'Fecha de emision del comprobante de pago,' +
                         'Tipo del comprobante de pago que se modifica,' +
                         'Numero de serie del comprobante de pago que se modifica,' +
                         'Numero del comprobante de pago que se modifica,' +
                         'Identificacion del Contrato o del proyecto ,\n';
                     break;
                     case "4":
                         var cabeceraCSV = 
                         'RUC del Generador,' +
                         'Nombre Generador,' +
                         'Periodo,' +
                         'Código de Anotación de Registro (CAR),' +
                         'Fecha de emision del Comprobante de Pago,' +
                         'Fecha de Vencimiento o Fecha de Pago,' +
                         'Tipo de Comprobante de Pago o Documento,' +
                         'Numero serie del comprobante de pago,' +
                         'Numero del comprobante de pago o documento,' +
                         'Para efectos del registro de tickets o cintas emitidos por maquinas registradoras ,' +
                         'Tipo de Documento de Identidad del cliente,' +
                         'Numero de Documento de Identidad del cliente,' +
                         'Apellidos y nombres denominacion o razon social  del cliente,' +
                         'Valor facturado de la exportacion,' +
                         'Base imponible de la operacion gravada,' +
                         'Descuento de la Base Imponible,' +
                         'Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                         'Descuento del Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                         'Importe total de la operacion exonerada,' +
                         'Importe total de la operacion inafecta ,' +
                         'Impuesto Selectivo al Consumo,' +
                         'Base imponible de la operacion gravada con el Impuesto a las Ventas del Arroz Pilado,' +
                         'Impuesto a las Ventas del Arroz Pilado ,' +
                         'Impuesto al consumo de las bolsas de plastico,' +
                         'Otros conceptos tributos y cargos que no forman parte de la base imponible,' +
                         'Importe total del comprobante de pago,' +
                         'Codigo  de la Moneda,' +
                         'Tipo de cambio,' +
                         'Fecha de emision del comprobante de pago,' +
                         'Tipo del comprobante de pago que se modifica,' +
                         'Numero de serie del comprobante de pago que se modifica,' +
                         'Numero del comprobante de pago que se modifica,' +
                         'Identificacion del Contrato o del proyecto ,\n';
                     break;
                     case "5.1":
                         var cabeceraCSV = 
                         'RUC del Generador,' +
                         'Nombre Generador,' +
                         'Periodo,' +
                         'Código de Anotación de Registro (CAR),' +
                         'Fecha de emision del Comprobante de Pago,' +
                         'Fecha de Vencimiento o Fecha de Pago,' +
                         'Tipo de Comprobante de Pago o Documento,' +
                         'Numero serie del comprobante de pago,' +
                         'Numero del comprobante de pago o documento,' +
                         'Para efectos del registro de tickets o cintas emitidos por maquinas registradoras ,' +
                         'Tipo de Documento de Identidad del cliente,' +
                         'Numero de Documento de Identidad del cliente,' +
                         'Apellidos y nombres denominacion o razon social  del cliente,' +
                         'Valor facturado de la exportacion,' +
                         'Base imponible de la operacion gravada,' +
                         'Descuento de la Base Imponible,' +
                         'Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                         'Descuento del Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                         'Importe total de la operacion exonerada,' +
                         'Importe total de la operacion inafecta ,' +
                         'Impuesto Selectivo al Consumo,' +
                         'Base imponible de la operacion gravada con el Impuesto a las Ventas del Arroz Pilado,' +
                         'Impuesto a las Ventas del Arroz Pilado ,' +
                         'Impuesto al consumo de las bolsas de plastico,' +
                         'Otros conceptos tributos y cargos que no forman parte de la base imponible,' +
                         'Importe total del comprobante de pago,' +
                         'Codigo  de la Moneda,' +
                         'Tipo de cambio,' +
                         'Fecha de emision del comprobante de pago,' +
                         'Tipo del comprobante de pago que se modifica,' +
                         'Numero de serie del comprobante de pago que se modifica,' +
                         'Numero del comprobante de pago que se modifica,' +
                         'Identificacion del Contrato o del proyecto,';
                         'Inconsitencia en el tipo de cambio,' +
                         'Indicador de comprobantes de pago cancelados con medio de pago,' +
                         'Estado,\n'
                     break;
                     case "5.2":
                         var cabeceraCSV = 
                         'Periodo,' +
                      'Numero correlativo del mes o Codigo unico de la Operacion (CUO),' +
                      'Numero correlativo del asiento contable,' +
                      'Fecha de emision del Comprobante de Pago,' +
                      'Fecha de Vencimiento o Fecha de Pago,' +
                      'Tipo de Comprobante de Pago o Documento,' +
                      'Numero serie del comprobante de pago,' +
                      'Numero del comprobante de pago o documento,' +
                      'Para efectos del registro de tickets o cintas emitidos por maquinas registradoras ,' +
                      'Tipo de Documento de Identidad del cliente,' +
                      'Numero de Documento de Identidad del cliente,' +
                      'Apellidos y nombres denominacion o razon social  del cliente,' +
                      'Base imponible de la operacion gravada,' +
                      'Impuesto General a las Ventas y/o Impuesto de Promocion Municipal,' +
                      'Impuesto al Consumo de la Bolsa de Plastico,' + 
                      'Otros conceptos tributos y cargos que no forman parte de la base imponible,' +
                      'Importe total del comprobante de pago,' +
                      'Codigo  de la Moneda,' +
                      'Tipo de cambio,' +
                      'Fecha de emision del comprobante de pago,' +
                      'Tipo del comprobante de pago que se modifica,' +
                      'Numero de serie del comprobante de pago que se modifica,' +
                      'Numero del comprobante de pago que se modifica,' +
                      'Error tipo 1: inconsistencia en el tipo de cambio,' +
                      'Indicador de Comprobantes de pago cancelados con medios de pago,' +
                      'Estado,\n';
                     break;
                 }
                 if (filterArchivosGen == fileId) {
                     //Se generĂ³ un solo archivo menor a 1000 registros
                     log.debug({
                         title: 'myObj',
                         details: 'CADENA DE ARCHIVOS GENERADOS ' + filterArchivosGen
                     });
                     var fileLoad = file.load({
                         id: filterArchivosGen
                     });
                     var contentFile = '';
                     if (fileLoad.size < 10485760) {
                         contentFile = fileLoad.getContents();
                     }
                     switch(anexo){
                         case "2":
                             var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040001' + '1' + tieneInfo + '1' +'2_'+ fileId;
                             break;
                         case "3":
                             var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040002' + '1' + tieneInfo + '1' +'2_'+ fileId;
                             break;
                         case "4":
                             var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040003' + '1' + tieneInfo + '1' +'201_'+ fileId;
                             break;
                         case "5.1":
                             var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040004' + '1' + tieneInfo + '1' +'201_'+ fileId;
                             break;  
                         case "5.2":
                             var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040005' + '1' + tieneInfo + '1' +'201_'+ fileId;
                             break;                
                         }
                     
                     if (filterFormat == 'CSV') {
                         contentFile = contentFile.replace(/\|/g, ',');
                         contentFile = cabeceraCSV + contentFile;
                     }
                     var fileFinal = file.create({
                         name: nameReportGenerated_N + terminacionFile,
                         fileType: tipoFormato,
                         contents: contentFile,
                         encoding: file.Encoding.UTF8,
                         folder: folderReportGenerated,
                         isOnline: true
                     });
                     var fileId = fileFinal.save();
                     var fileAux = file.load({
                         id: fileId
                     });
                     log.debug({
                         title: 'myObj',
                         details: 'URL DESCARGA DE ARCHIVO FINAL ' + fileAux.url
                     });
                     /*var customRecord = record.create({
                         type: 'customrecord_ns_custrec_gen_logs',
                         isDynamic: true
                     });*/
                     var customRecord = record.load({
                         type: 'customrecord_ns_custrec_gen_logs',
                         id: recordIdAux
                     });
                     if (featureSubsidiary || featureSubsidiary == 'T') {
                         var nameData = {
                             custrecord_ns_subsidiary_log: filterSubsidiary,
                             custrecord_ns_periodo_log: filterPostingPeriod,
                             custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                             custrecord_ns_status_log: 'Generated',
                             custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                             custrecord_ns_book_log: 'SIRE - Registro de Ventas - Anexo ' + anexo
                         };
                     } else {
                         var nameData = {
                             custrecord_ns_periodo_log: filterPostingPeriod,
                             custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                             custrecord_ns_status_log: 'Generated',
                             custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                             custrecord_ns_book_log: 'SIRE - Registro de Ventas - Anexo '+ anexo
                         };
                     }
                     for (var key in nameData) {
                         if (nameData.hasOwnProperty(key)) {
                             customRecord.setValue({
                                 fieldId: key,
                                 value: nameData[key]
                             });
                         }
                     }
                     var recordId = customRecord.save({
                         enableSourcing: false,
                         ignoreMandatoryFields: false
                     });

                     /*var featureRecord = record.delete({
                      type: 'customrecord_ns_custrec_gen_logs',
                      id: recordIdAux,
                     });*/

                 } else {
                     //Se generaron mas de un archivo de 1000 registros
                     log.debug({
                         title: 'myObj',
                         details: 'CADENA DE ARCHIVOS GENERADOS ' + filterArchivosGen
                     });
                     var filesCreados = filterArchivosGen.split(';');
                     var correlativoFile = '';
                     if (filesCreados.length <= corteRegistros) {
                         var contentFile = '';
                         for (var i = 0; i < filesCreados.length; i++) {
                             var fileLoad = file.load({
                                 id: filesCreados[i]
                             });
                             if (fileLoad.size < 10485760) {
                                 contentFile = contentFile + fileLoad.getContents();
                             }
                             if (i == 0) {
                                 correlativoFile = filesCreados[i]
                             }
                         }

                         switch(anexo){
                             case "2":
                                 var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040001' + '1' + tieneInfo + '1' + '2_' + correlativoFile;
                                 break;
                             case "3":
                                 var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040002' + '1' + tieneInfo + '1' + '2_' + correlativoFile;
                                 break;
                             case "4":
                                 var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040003' + '1' + tieneInfo + '1' + '201_' + correlativoFile;
                                 break;
                             case "5.1":
                                 var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040004' + '1' + tieneInfo + '1' + '201_' + correlativoFile;
                                 break;
                             case "5.2":
                                 var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040005' + '1' + tieneInfo + '1' + '201_' + correlativoFile;
                                 break;                
                             }
                         
                         if (filterFormat == 'CSV') {
                             contentFile = contentFile.replace(/\|/g, ',');
                             contentFile = cabeceraCSV + contentFile;
                         }
                         var fileFinal = file.create({
                             name: nameReportGenerated_N + terminacionFile,
                             fileType: tipoFormato,
                             contents: contentFile,
                             encoding: file.Encoding.UTF8,
                             folder: folderReportGenerated,
                             isOnline: true
                         });
                         var fileId = fileFinal.save();
                         var fileAux = file.load({
                             id: fileId
                         });
                         log.debug({
                             title: 'myObj',
                             details: 'URL DESCARGA DE ARCHIVO FINAL ' + fileAux.url + '&_xd=T'
                         });
                         /*var customRecord = record.create({
                             type: 'customrecord_ns_custrec_gen_logs',
                             isDynamic: true
                         });*/
                         var customRecord = record.load({
                             type: 'customrecord_ns_custrec_gen_logs',
                             id: recordIdAux
                         });
                         if (featureSubsidiary || featureSubsidiary == 'T') {
                             var nameData = {
                                 custrecord_ns_subsidiary_log: filterSubsidiary,
                                 custrecord_ns_periodo_log: filterPostingPeriod,
                                 custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                 custrecord_ns_status_log: 'Generated',
                                 custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                 custrecord_ns_book_log: 'SIRE - Registro de Ventas - Anexo ' + anexo
                             };
                         } else {
                             var nameData = {
                                 custrecord_ns_periodo_log: filterPostingPeriod,
                                 custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                 custrecord_ns_status_log: 'Generated',
                                 custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                 custrecord_ns_book_log: 'SIRE - Registro de Ventas - Anexo ' + anexo
                             };
                         }
                         for (var key in nameData) {
                             if (nameData.hasOwnProperty(key)) {
                                 customRecord.setValue({
                                     fieldId: key,
                                     value: nameData[key]
                                 });
                             }
                         }
                         var recordId = customRecord.save({
                             enableSourcing: false,
                             ignoreMandatoryFields: false
                         });
                         /*var featureRecord = record.delete({
                    type: 'customrecord_ns_custrec_gen_logs',
                    id: recordIdAux,
                   });*/
                     } else {
                         var cuentaRegistroCreado = 1;
                         var contentFile = '';

                         for (var i = 0; i < filesCreados.length; i++) {
                             var fileLoad = file.load({
                                 id: filesCreados[i]
                             });
                             if (i == 0) {
                                 correlativoFile = filesCreados[i]
                             }
                             if (fileLoad.size < 10485760) {
                                 contentFile = contentFile + fileLoad.getContents();
                             }
                             if ((i + 1) % corteRegistros == 0 || (i + 1) == filesCreados.length) {
                                 switch(anexo){
                                     case "2":
                                         var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040001' + '1' + tieneInfo + '1' + '2_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
                                         break;
                                     case "3":
                                         var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040002' + '1' + tieneInfo + '1' + '2_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
                                         break;
                                     case "4":
                                         var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040003' + '1' + tieneInfo + '1' + '201_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
                                         break;
                                     case "5.1":
                                         var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040004' + '1' + tieneInfo + '1' + '201_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
                                         break;               
                                     case "5.2":
                                         var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(periodStartDate) + '14040005' + '1' + tieneInfo + '1' + '201_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
                                         break;  
                                     }
                                 
                                 if (filterFormat == 'CSV') {
                                     contentFile = contentFile.replace(/\|/g, ',');
                                     contentFile = cabeceraCSV + contentFile;
                                 }
                                 var fileFinal = file.create({
                                     name: nameReportGenerated_N + terminacionFile,
                                     fileType: tipoFormato,
                                     contents: contentFile,
                                     encoding: file.Encoding.UTF8,
                                     folder: folderReportGenerated,
                                     isOnline: true
                                 });
                                 var fileId = fileFinal.save();
                                 var fileAux = file.load({
                                     id: fileId
                                 });
                                 log.debug({
                                     title: 'myObj',
                                     details: 'URL DESCARGA DE ARCHIVO FINAL ' + cuentaRegistroCreado + ': ' + fileAux.url
                                 });
                                 contentFile = '';
                                 var customRecord = null;
                                 if (cuentaRegistroCreado == 1) {
                                     customRecord = record.load({
                                         type: 'customrecord_ns_custrec_gen_logs',
                                         id: recordIdAux
                                     });
                                 } else {
                                     customRecord = record.create({
                                         type: 'customrecord_ns_custrec_gen_logs',
                                         isDynamic: true
                                     });
                                 }
                                 /*var customRecord = record.create({
                                     type: 'customrecord_ns_custrec_gen_logs',
                                     isDynamic: true
                                 });*/
                                 if (featureSubsidiary || featureSubsidiary == 'T') {
                                     var nameData = {
                                         custrecord_ns_subsidiary_log: filterSubsidiary,
                                         custrecord_ns_periodo_log: filterPostingPeriod,
                                         custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                         custrecord_ns_status_log: 'Generated',
                                         custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                         custrecord_ns_book_log: 'SIRE - Registro de Ventas - Anexo ' + anexo
                                     };
                                 } else {
                                     var nameData = {
                                         custrecord_ns_periodo_log: filterPostingPeriod,
                                         custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
                                         custrecord_ns_status_log: 'Generated',
                                         custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
                                         custrecord_ns_book_log: 'SIRE - Registro de Ventas - Anexo ' + anexo
                                     };
                                 }
                                 for (var key in nameData) {
                                     if (nameData.hasOwnProperty(key)) {
                                         customRecord.setValue({
                                             fieldId: key,
                                             value: nameData[key]
                                         });
                                     }
                                 }
                                 var recordId = customRecord.save({
                                     enableSourcing: false,
                                     ignoreMandatoryFields: false
                                 });

                                 cuentaRegistroCreado++;
                                 /*var featureRecord = record.delete({
                    type: 'customrecord_ns_custrec_gen_logs',
                    id: recordIdAux,
                   });*/

                             }
                         }
                     }
                 }
             }
         } catch (e) {
             log.error('e', e);
             var subject = 'Fatal Error: Unable to transform salesorder to item fulfillment!';
             var authorId = -5;
             var recipientEmail = 'soledad.galvez@nusuite.la';
             email.send({
                 author: authorId,
                 recipients: recipientEmail,
                 subject: subject,
                 body: 'Fatal error occurred in script: ' + runtime.getCurrentScript().id + '\n\n' + JSON.stringify(e)
             });
         }
     }

     function corregirLongitud(valorCampo, formatoCampo, longitudCampo) {
         if (valorCampo != '') {
             if (!isNaN(valorCampo)) {
                 if (valorCampo.length <= longitudCampo * -1) {
                     valorCampo = (formatoCampo + valorCampo).slice(longitudCampo);
                 } else {
                     valorCampo = valorCampo.substr(valorCampo.length + longitudCampo);
                 }
             }
             if (isNaN(valorCampo)) {
                 if (valorCampo.length > longitudCampo * -1) {
                     valorCampo = valorCampo.substr(valorCampo.length + longitudCampo);
                 }
             }
         }
         return valorCampo;
     }

     

     function retornaPeriodoString(periodStartDate) {
         var periodStartDate = format.parse({
             value: periodStartDate,
             type: format.Type.DATE
         });

         var month = periodStartDate.getMonth() + 1;

         if ((month + '').length == 1) {
             month = '0' + month;
         }

         var year = periodStartDate.getFullYear();

         return '' + year + month + '00';
     }

     
     function retornaPeriodoStringShort(periodStartDate) {
         var periodStartDate = format.parse({
             value: periodStartDate,
             type: format.Type.DATE
         });

         var month = periodStartDate.getMonth() + 1;

         if ((month + '').length == 1) {
             month = '0' + month;
         }

         var year = periodStartDate.getFullYear();

         return '' + year + month;
     }

     function getIndexesForCustomerData() {
         var indexes = {
             tipoDocumentoIdentidad: 10,
             numeroRuc: 11,
             nombreCompleto: 12
         };
         var hasJobsFeature = runtime.isFeatureInEffect({ feature: "JOBS" });
         log.error("hasJobsFeature", hasJobsFeature);
         if (!hasJobsFeature) return indexes;
         indexes.tipoDocumentoIdentidad = 50;
         indexes.numeroRuc = 51;
         indexes.nombreCompleto = 52;
         return indexes;
     }

     function getLegacyOrSuiteTaxSearchIds() {
         var suitetaxFeature = runtime.isFeatureInEffect({
             feature: "TAX_OVERHAULING"
         });
         if (suitetaxFeature) {
             return {
                 registroVentaSearch: "customsearch_ns_pe_reg_ventas_st",
                 registroVentaTTGSearch: "customsearch_ns_pe_reg_ventas_ttg_st"
             }
         } else {
             return {
                 registroVentaSearch: "customsearch_ns_pe_registro_ventas",
                 registroVentaTTGSearch: "customsearch_ns_pe_registro_ventas_ttg"
             }
         }
     }

     return {
         execute: execute
     };
 });