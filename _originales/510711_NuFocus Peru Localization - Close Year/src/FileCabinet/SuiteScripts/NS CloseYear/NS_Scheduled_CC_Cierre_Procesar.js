/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 * @NModuleScope SameAccount
 */
define(['N/file', 'N/record', 'N/runtime', 'N/search', 'N/task',"./ns_library_closeyear_journal_all"], 
  function(file, record, runtime, search, task, libjournal) {

        //CONSTANTES PARA FUNCIONAMIENTO DEL SCRIPT
        //const PROCESO_INICIAR_PENDIENTE=1;//INICIA EL PROCESO A PARTIR DE EL ITEM DE LA SECUENCIA QUE SE ENCUENTRA EN ESTADO PENDIENTE
        const PROCESO_RESET_STATUS=1; //LIMPIA EL ESTADO DE LOS ITEMS (DETALLE Y CABECERA)
        const PROCESO_RESET_STATUS_DELETE_JOURNALS=1;//ELIMINA PREVIAMENTE LOS JOURNALS RELACIONADOS AL RESETEAR EL STATUS
        const PROCESO_RESET_DETALLE_ELIIMAR=1; //ELIMINA EL DETALLE AL MOMENTO DE RESETAR EL STATUS
        const PROCESO_SOLO_CTAS_SALDO=1; //SOLO SE INCLUYEN LAS CUENTAS ORIGEN QUE POSEAN SALDO (TAMBIÉN SI SOLO SE VALIDAN CUENTAS CON SALDO)
        const PROCESO_GENERA_ASTO_CIERRE_NACIONAL=1; //GENERA ASIENTOS DE CIERREN EN SOLES
        const PROCESO_GENERA_ASTO_CIERRE_EXTRANJERA=1; //GENERA ASIENTOS DE CIERREN EN SOLES
        const PROCESO_JOURNAL_APPROVALSTATUS=2;//ESTADO DE APROBACIÓN PARA EL JOURNAL (2=APROBADO)
        
        const PROCESO_CLOSING_JOURNAL_VALUE=true; //VALOR POR DEFAULT 
        const PROCESO_OPENING_JOURNAL_VALUE=false; //VALOR POR DEFAULT

        //const PROCESO_ACUMULA_SALDO_CIERRE=1; //INDICA QUE LOS SALDOS DE UN CIERRE SE ACUMULAN Y SE TRASLADAN AL SIGUIENTE PROCESO DE TIPO CIERRE
        const PROCESO_CONTINUA_ERROR=1;//INDICA QUE LA SECUENCIA CONTINUA EN CASO HAYA ERROR
        const PROCESO_GENERA_LOG_TXT_CIERRE=1;//GENERA UN ARCHIVO TXT PARA CADA LINEA DE ASIENTO DE CIERRE (SOLES Y DOLARES)

        //CONSTANTES PARA EL ESTADO DEL PROCESO
        const estado_pendiente=1;
        const estado_procesando=2;
        const estado_finalizado=3;
        const estado_error=4;

        //CONSTANTES PARA EL CURRENCY CODE
        const currencyCodeSoles='PEN';
        const currencyCodeDolares='USD';
        const accountOpeningBalanceIdSoles=3200;
        const accountOpeningBalanceIdDolares=3200;

        /*
        //VARIABLES GLOBALES PARA ASIENTO DE CANCELACION
        var g_CuentaDestinoId; //ID DE CUENTA DESTINO DE ASIENTO ANTERIOR
        var g_CuentaDestino; //CUENTA DESTINO DE ASIENTO ANTERIOR
        var g_SaldoCuentaDestino=0; //SALDO CUENTA DESTINO ACUMULADO
        var g_Debe_ant=0; //DEBE DE CUENTA DESTINO ASIENTO ANTERIOR
        var g_Haber_ant=0; //HABER DE CUENTA DESTINO DE ASIENTO ANTERIOR
        var g_SaldoAcumSecuencia=0; //ACUMULA SALDOS Y LOS TRASPASA ENTRE LAS CUENTAS DE DESTINO DE CASA SECUENCIA (ASIENTO)
        var g_DH_ant='';
        
        var g_AstoCancAnt; //ASIENTO DE CANCELACIÓN DE LA SECUENCIA ANTERIOR
        var g_debe_acum_cierre=0;// DEBE ACUMULADO EN CIERRE DE PROCESO
        var g_haber_acum_cierre=0;// HABER ACUMULADO EN CIERRE DE PROCESO
        var g_saldo_acum_cierre=0;//SALDO ACUMULADO (DEBE - HABER)
        //FIN AGREGADO 
        */

        //CREAR UNA MATRIZ BIDIMENSIONAL PARA ALMACENAR LOS ASIENTOS -- DEPENDE DE VARIABLE g_JournalComprobante (1= UN COMPROBANTE POR ASIENTO) 
        var matrix = []; // Matriz bidimensional    

        var idSubsidiaria; //ID DE SUBSIDIARIA
        var idAnio; //ID AÑO 
        var currencyId; //ID MONEDA
        var astocancId;

        var paramSubsidi = idSubsidiaria;
        var paramPeriodo = idAnio;
        var subsidi = '';
        var NroRuc = '';
        
        var filterFormat = null;
        var periodstartdate = '';
        var periodenddate = '';
        var periodname = '';
        var periodForLog;
        var anioperiodoend = '';
        var mesperiodo = '';
        var LOGRECORD_ID = 'customrecord_ns_custrec_gen_logs';
        var scriptObj = runtime.getCurrentScript();

        var slparam1='';
        var slparam2='';
        var slparam3='';
        var slparam4='';
        var astocierInternalId='';

        

        //FUNCION PRINCIPAL
        function execute(context) {
          /**
           * 1. OBTENER SALDOS PARA CUENTAS DENTRO DEL PERIODO POR SUBSIDIARIA
           * 2. OBTENER SECUENCIA DE PROCESO DE CANCELACION
           * 3. ITERAR EN SECUENCIA Y PROCESAR SECUENCIA
           */
            
              try
              {
                //log.debug('Parametro Script', scriptObj);
                idSubsidiaria = scriptObj.getParameter("custscript_ns_cie_subsi");
                idAnio = scriptObj.getParameter({ name: 'custscript_ns_cie_id_anio'});
                Anio = scriptObj.getParameter({ name: 'custscript_ns_cie_anio' });
                UltimoPerido = scriptObj.getParameter({ name: 'custscript_ns_cie_ultimo_period'});
                internalId = scriptObj.getParameter({ name: 'custscript_ns_asto_cie_id'});

                log.debug('Parametros: ', idSubsidiaria + ' - ' + idAnio + ' - ' + Anio + ' - ' + UltimoPerido + ' - ' + internalId);
             
              }
            catch (e) {
                log.error('Error al obtener los parámetros:', e.message);
                return false;
            }
            
            //ANTES DE PROCESAR SE PODRÁ RESETEAR EL ESTADO DE LA CABECERA Y EL DETALLE
            if (PROCESO_RESET_STATUS==1)
            {
              log.debug('Reset Status Secuencia', internalId);
              resetStatusProcess(internalId, PROCESO_RESET_DETALLE_ELIIMAR);
              log.debug('Fin Reset Status Secuencia', internalId);
            }

            //OBTENER DATOS DE SUBSIDIARIA
            var featuresubs = runtime.isFeatureInEffect({ feature: "SUBSIDIARIES" });
            if (featuresubs == false) {
              var company = config.load({ type: config.Type.COMPANY_INFORMATION });

              var namecom = company.getValue('legalname');
              NroRuc = subsidiary.getValue('employerid');
              company = null;
              subsidi = namecom;
            } else {
              if (idSubsidiaria != null && idSubsidiaria != '') {
                subsidiary = record.load({ type: record.Type.SUBSIDIARY, id: idSubsidiaria });

                subsidi = subsidiary.getValue('legalname');
                NroRuc = subsidiary.getValue('federalidnumber');
                currencyId= subsidiary.getValue('currency');

              }
            }

            log.debug(subsidi + ' - ' + NroRuc + ' - ' + idAnio + ' - ' + currencyId );

            //OBTENER DATOS DE PERIODO
            var perLookup = search.lookupFields({
              type: search.Type.ACCOUNTING_PERIOD,
              id: Anio,
              columns: ['periodname', 'startdate', 'enddate','internalid']
            });
            
            periodo = perLookup.periodname;
            periodstartdate = perLookup.startdate;
            periodenddate = perLookup.enddate;
            periodname = periodo;
            periodid = perLookup.internalid;
            periodid = periodid[0].value;
             
            //periodForLog = getPeriodForLog(periodenddate);
            periodForLog = UltimoPerido
            
            log.debug('periodid', periodid + ' - ' + periodForLog + ' - ' + periodenddate);
                          
            var searchId='';
            
            //GENERAR LOS ASIENTOS DE CIERRE
            //BUCLE DE 2 PASOS (1=MONEDA NACIONAL / 2=MONEDA EXTRANJERA)
            var procesar=false;
            var memoCabe='Asiento de Cierre'; // Memo para Cabecera de Journal
            var estadoCabecera;

            actualizaEstadoProceso(internalId, estado_procesando);

            for (var i = 0; i < 2; i++) 
            {
                var idCurrency;
                var currencyCode;
                var saldo=0;
                var saldoAcum=0;
                var debe=0;
                var haber=0;
                var departamento;
                var clase;
                var ubicacion;

                log.debug('bucle', i);

                if (i==0)
                {
                  //JOURNAL DE MONEDA NACIONA
                  searchId='customsearch_ns_sf_cierre_apertura_mn';
                  if (PROCESO_GENERA_ASTO_CIERRE_NACIONAL==1)
                  {
                      currencyCode=currencyCodeSoles;
                      idCurrency=obtenerIdMonedaPorCodigo(currencyCode);
                      memoCabe='Asiento de Cierre ' + currencyCode;
                      procesar=true;
                  }
                }                    

                if (i==1)
                {
                  //JOURNAL DE MONEDA EXTRANJERA
                    searchId='customsearch_ns_sf_cierre_apertura_me';
                    if (PROCESO_GENERA_ASTO_CIERRE_EXTRANJERA==1)
                    {
                        currencyCode=currencyCodeDolares;
                        idCurrency=obtenerIdMonedaPorCodigo(currencyCode);
                        memoCabe='Asiento de Cierre ' + currencyCode;
                        procesar=true;
                    }
                }

                if (procesar)
                {

                   var detalleId;
                    if (PROCESO_RESET_STATUS==1 && PROCESO_RESET_DETALLE_ELIIMAR==1)
                    {
                      //EN CASO SE HAYAN ELIMINADO LOS RGISTROS DE DETALLE SE AGREGAN EN ESTADO PROCESANDO
                      detalleId= addDetailRecord(internalId, null, estado_procesando, '');
                    }
                    else
                    {
                      //ACTUALIZAR ESTADO A´PROCESANDO'
                      // Paso 2: Iterar sobre los registros relacionados en la tabla hija y actualizar los campos necesarios
                      log.debug('Ingreso a procesar', internalId);
                      var filtroDetalle = [['custrecord_ns_pe_ac_det_parent', 'is', internalId]];
                      var detalleRecordTypeId = 'customrecord_ns_pe_ac_det';
                      var detalleSearch = searchRecord(detalleRecordTypeId, filtroDetalle);
                      //SELECCIONAR EL REGISTRO CORRESPONDIENTE A LA SECUENCIA
                      if (detalleSearch!=null && detalleSearch.length>=i)
                      {
                        var detailRecord= detalleSearch[i];
                        updateDetailStatusProcess(detailRecord, null, estado_procesando,'');
                      }

                    }

                    var stringContentReport='';
                    var cierreSeach = search.load({
                        id: searchId
                        });
                                
                        var filters = cierreSeach.filters;
                        var filterOne = search.createFilter({
                        name: 'postingperiod',
                        operator: search.Operator.ANYOF,
                        values: paramPeriodo
                        });
            
                        var filterTwo = search.createFilter({
                          name: 'enddate',
                          join: 'accountingperiod',
                          operator: search.Operator.ONORBEFORE,
                          values: periodenddate
                        });
                        filters.push(filterTwo);
            
                        var filterThree = search.createFilter({ 
                          name: 'subsidiary',
                          operator: search.Operator.ANYOF,
                          values: idSubsidiaria
                        });
                        filters.push(filterThree);      
                          
                        // EJECUTAR SEARCH
                        var cierreSearchResult = cierreSeach.run().getRange({
                          start: 0,
                          end: 1000 
                          });              

                        var cantidadRegistrosSaldo=cierreSearchResult.length;
                        log.debug('PRINCIPAL - Cantidad registros Saldos Cuenta:', searchId + ' ' + cantidadRegistrosSaldo);      
                        
                        if (cantidadRegistrosSaldo > 0)
                        {
                            //EXISTEN CUENTAS CON SALDO, SE GENERA ASIENTO
                            //INVERTIR LOS MONTOS EN DEBE Y HABER
                            for (var x = 0; x < cierreSearchResult.length; x++) {

                                var row = []; // Fila actual
                                var result=cierreSearchResult[x];
                                var columns = result.columns;
                                var idCuenta=result.getValue(columns[0]);
                                var codigoCuenta=result.getValue(columns[1]);
                                saldo= parseFloat(result.getValue(columns[2]));
                                var tipoCuenta=result.getValue(columns[3]);
                                var nombreCuenta=result.getValue(columns[4]);

                                if (saldo>0) //SI ES POSITIVO VA AL HABER
                                {
                                    debe=0;
                                    haber=Math.abs(saldo);
                                }
                                else
                                {
                                    debe=Math.abs(saldo);
                                    haber=0;
                                }

                                saldoAcum+= saldo;

                                var memo='Asiento de Cierre';

                                log.debug('Saldos:', idCuenta + ' - ' + codigoCuenta + ' - ' + saldo + ' - ' + saldoAcum);
                                stringLine=idCuenta + '|' + codigoCuenta + '|' + nombreCuenta + '|' + debe + '|' + haber + '|\n';
                                stringContentReport+=stringLine;

                                //AGREGAR CAMPOS A LA FILA
                                row.push(idCuenta);
                                row.push(codigoCuenta);
                                row.push(debe);
                                row.push(haber);
                                row.push(memoCabe);
                                row.push(departamento);
                                row.push(clase);
                                row.push(ubicacion);
                                //AGREGAR FILA A LA MATRIZ
                                matrix.push(row);
                                row = []; 
                                
                            }
                            //HACER QUE CUADRE EL ASIENTO CONTRA CUENTA DESTINO
                            if (saldoAcum>0)
                            {
                                debe=Math.abs(saldoAcum);
                                haber=0;
                            }
                            else
                            {
                                debe=0;
                                haber=Math.abs(saldoAcum);
                            }

                            if (i==0)
                                idCuenta=accountOpeningBalanceIdSoles;
                            else
                                idCuenta=accountOpeningBalanceIdDolares;
                            
                            var accountData = getAccountDataByNumber(idCuenta);
                            log.debug('Cuenta Destino', accountData);
                            
                            stringLine=accountData.id + '|' + accountData.number + '|' + accountData.name + '|' + debe + '|' + haber + '|\n';
                            stringContentReport+=stringLine;

                            //AGREGAR LINEA DE DESTINO A MATRIZ
                            //AGREGAR CAMPOS A LA FILA
                            row.push(accountData.id);
                            row.push(accountData.number);
                            row.push(debe);
                            row.push(haber);
                            row.push(memoCabe);
                            row.push(departamento);
                            row.push(clase);
                            row.push(ubicacion);
                            //AGREGAR FILA A LA MATRIZ
                            matrix.push(row);
                            row = [];

                            //GENERAR TXT
                            if (stringContentReport!='' && PROCESO_GENERA_LOG_TXT_CIERRE==1)
                            {
                                //resultadoProceso=false;
                                //log.debug(stringContentReport);

                                // Obtener el ID de la carpeta de destino del archivo
                                var folderId = scriptObj.getParameter({
                                name: 'custscript_ns_filecabinet_id' // Reemplazar 'custscript_folder_id' con el nombre de tu parámetro
                                });
                            
                                //log.debug(folderId);
                                var urlPrefix='https://5091977-sb1.app.netsuite.com';
                                // Crear un archivo
                                    
                                var fileName='Asto_Cierre_' + currencyCode + '_' + NroRuc + '_' + periodname + '.txt';

                                var fileObj = file.create({
                                name: fileName,
                                fileType: file.Type.PLAINTEXT,
                                contents: stringContentReport,
                                encoding: file.Encoding.UTF8,
                                folder: folderId,
                                                    isOnline: true
                                });

                                
                                var fileId = fileObj.save();
                                                fileObj.url
                                                log.debug({
                                                    title: 'Proceso',
                                                    details: 'FINALIZANDO SCHEDULED ASIENTO CIERRE - FILE GENERADO CON ID: ' + fileId
                                                });

                                                var fileAux = file.load({
                                                id: fileId
                                            });

                                var fileUrl=''
                                if (fileUrl!=null)
                                fileUrl= urlPrefix + fileAux.url;

                                log.debug('URL Archivo', fileUrl);

                            }


                            //GUARDAR JOURNAL
                            log.debug('Matrix data ', matrix); 
                            var idPeriodox = parseInt(periodForLog, 10);
                            //memoCabe += ' ' + currencyCode;

                            var detalleEstado;
                            var nsAsientoRel;
                            var estadoDetalle;

                            if (matrix!=null && matrix.length>0)
                            {
                                detalleEstado=fileUrl;//'<a href="' + urlPrefix + fileAux.url + '">' + 'Descargar' + '</a>';
                                try
                                {
                                  nsAsientoRel = libjournal.crearJournal(idSubsidiaria, periodenddate, idPeriodox, memoCabe, idCurrency, PROCESO_JOURNAL_APPROVALSTATUS, PROCESO_CLOSING_JOURNAL_VALUE, PROCESO_OPENING_JOURNAL_VALUE, matrix);
                                  estadoDetalle=estado_finalizado;
                                  estadoCabecera=estado_finalizado;
                                  log.debug('Journal ID: ', nsAsientoRel);
                                }
                                catch(error)
                                {
                                  nsAsientoRel=null;
                                  estadoDetalle=estado_error;
                                  estadoCabecera=estado_pendiente;
                                  detalleEstado='Error - ' + error.message
                                  log.debug('Error: ', error.message);;
                                }
                            }
                            else
                            {
                                detalleEstado='No existen Cuentas - No se ha Generado el Journal';
                                log.debug('Matrix', 'No Existen Cuentas - No se genera Journal');
                            }

                            //ACTUALIZAR ESTADO A FINALIZADO
                            var detalleRecordTypeId = 'customrecord_ns_pe_ac_det';
                            var filtroDetalle = [['custrecord_ns_pe_ac_det_parent', 'is', internalId]];
                            var detalleSearch = searchRecord(detalleRecordTypeId, filtroDetalle);
                            //SELECCIONAR EL REGISTRO CORRESPONDIENTE A LA SECUENCIA
                            if (detalleSearch!=null && detalleSearch.length>=i)
                            {
                              var detalleId = detalleSearch[i].id;
                              var detalleRecord = loadRecord(detalleRecordTypeId, detalleId);
                              updateDetailStatusProcess(detalleRecord, nsAsientoRel, estadoDetalle, detalleEstado);
                            }

                            //limpiar matrix
                            matrix=[];
                        }

                        procesar=false;
                }
            }

            //ACTUALIZA ESTADO CABECERA
            actualizarEstadoProcesoFinal(internalId);
            /*
            var recordTypeId = 'customrecord_ns_pe_asi_cierre';
            var recordSelect = loadRecord(recordTypeId, internalId);
            if (recordSelect!=null)
            {
              updateStatusProcess(recordSelect,estadoCabecera);
            }
            log.debug('Estado Proceso', estadoCabecera);
            */
            
    }

    //ACTUALIZA EL ESTADO DEL PROCESO AL FINALIZAR LA SECUENCIA
  function actualizarEstadoProcesoFinal(astocancId)
  {

    var estadoFinal=estado_procesando;

    //2. OBTENER REGISTROS DE NS AC DETALLE Y EVALUAR ESTADOS
    var searchName = 'customrecord_ns_pe_ac_det';
  
    // Crea el objeto de búsqueda
    var mySearch = search.create({
      type: searchName,
      //columns: [], // Define las columnas que deseas recuperar en la consulta
      columns: [
      'custrecord_ns_pe_ac_det_parent', //PARENT
      'custrecord_ns_pe_ac_det_gen', //ASIENTO RALCIONADO
      'custrecord_ns_pe_ac_det_estado', //ESTADO
      'custrecord_ns_pe_ac_det_detalle',//DETALLE
      
  
    ],
  
      filters: [
        ['custrecord_ns_pe_ac_det_parent', 'anyof', [astocancId]], // Filtra por el campo 'custrecord_ns_pe_parent' usando un valor específico
      ],
    });
  
    /*
    // Agregar columna de ordenamiento
    mySearch.sortColumns = [
      search.createColumn({ name: 'custrecord_ns_num' }) // Ordenar por el campo 'custrecord_ns_num'
    ];
    */
  
    // Ejecuta la búsqueda y obtén los resultados
    var searchResults = mySearch.run().getRange({
      start: 0,
      end: 50, // Define la cantidad máxima de resultados que deseas obtener
    });
    
  
    //var salir=false;
  
     // CADA REGISTRO ES UN ITEM DE LA SECUENCIA DEL PROCESO DE CANCELACION
     //searchResults.forEach(function (result) {
      for (var i = 0; i < searchResults.length; i++) {

        var result = searchResults[i];
      
        var idSecuencia=result.id;
        //var internalId=result.getValue({name: 'custrecord_ns_pe_parent'});
        //var numero=result.getValue({name: 'custrecord_ns_num'});
        //var nsDetalle=result.getValue({name: 'custrecord156'}); //id de secuencia a procesar
        //var nsGeneracionAuto=result.getValue({name: 'custrecord157'});
        var nsEstado=result.getValue({name: 'custrecord_ns_pe_ac_det_estado'});
        //var nsAsientoRel=result.getValue({name: 'custrecord_ns_asiento_rel'});
        //var nsParent=result.getValue({name: 'custrecord_ns_pe_parent'});
        //var nsDetalleValidacion=result.getValue({name: 'custrecord_ns_detalle'});             

        estadoFinal=nsEstado;

        log.debug('ActualizarEstadoFinal', 'id Detalle: ' + idSecuencia + ' - ' + 'Estado: ' + nsEstado);

        if (parseInt(nsEstado)===estado_error){
          log.debug('Estado Error Encontrado', nsEstado);
          break;
        }

    //});
      }

    log.debug('actualizarEstadoProcesoFinal', astocancId + ' - ' + estadoFinal );

    actualizaEstadoProceso(astocancId, estadoFinal);
  
      
  };

    function obtenerIdMonedaPorCodigo(currencyCode) {
        var monedaRecordTypeId = 'currency';
      
        // Definir los filtros de la búsqueda
        var filters = [
          ['symbol', 'is', currencyCode]
        ];
      
        // Realizar la búsqueda de la moneda
        var monedaSearch = searchRecord(monedaRecordTypeId, filters);
      
        // Verificar si se encontró la moneda y devolver el ID
        if (monedaSearch && monedaSearch.length > 0) {
          return monedaSearch[0].id;
        }
      
        // Si no se encontró la moneda, devolver null
        return null;
      }

    function getAccountDataById(accountId) {
    // Crear una búsqueda para obtener los datos de la cuenta contable
    var accountSearch = search.create({
        type: search.Type.ACCOUNT,
        filters: [
        // Filtrar por el ID de la cuenta contable
        search.createFilter({
            name: 'internalid',
            operator: search.Operator.IS,
            values: accountId
        })
        ],
        columns: [
        // Agregar las columnas que deseas obtener de la cuenta contable
        'name', // Nombre de la cuenta
        'number', // Número de la cuenta
        'type', // Tipo de cuenta
        'balance' // Saldo de la cuenta
        ]
    });

    // Ejecutar la búsqueda y obtener los resultados
    var searchResult = accountSearch.run().getRange({
        start: 0,
        end: 1 // Obtener solo el primer resultado (ya que el ID es único)
    });
}

    function getAccountDataByNumber(number) {
        // Crear una búsqueda para obtener los datos de la cuenta contable
        var accountSearch = search.create({
            type: search.Type.ACCOUNT,
            filters: [
            // Filtrar por el ID de la cuenta contable
            search.createFilter({
                name: 'number',
                operator: search.Operator.IS,
                values: number
            })
            ],
            columns: [
            // Agregar las columnas que deseas obtener de la cuenta contable
            'internalId',//Id de la cuenta
            'name', // Nombre de la cuenta
            'number', // Número de la cuenta
            'type', // Tipo de cuenta
            'balance' // Saldo de la cuenta
            ]
        });
    
        // Ejecutar la búsqueda y obtener los resultados
        var searchResult = accountSearch.run().getRange({
            start: 0,
            end: 1 // Obtener solo el primer resultado (ya que el ID es único)
        });

    // Verificar si se encontró la cuenta contable
    if (searchResult.length > 0) {

        log.debug('Busqueda cta destino', 'encontrada. Número' + number);
        // Acceder a los datos de la cuenta contable desde el primer resultado
        var accountData = {
        id: searchResult[0].id,
        name: searchResult[0].getValue('name'),
        number: searchResult[0].getValue('number'),
        type: searchResult[0].getValue('type'),
        balance: searchResult[0].getValue('balance')
        // Agrega otras propiedades según las columnas que hayas seleccionado en la búsqueda
        };

        // Devolver los datos de la cuenta contable
        return accountData;
    } else {
        // Si no se encontró la cuenta contable con el ID dado, devolver null o un mensaje de error, según tu preferencia
        return null;
    }
}
    
    

    // Funciones auxiliares para realizar búsquedas y operaciones de carga y envío de registros.
    function searchRecord(recordType, filters) {
        return search.create({
        type: recordType,
        filters: filters
        }).run().getRange({ start: 0, end: 1000 }); // Ajusta el rango según tus necesidades.

        
    }
    
    function loadRecord(recordType, recordId) {
        return record.load({
        type: recordType,
        id: recordId,
        isDynamic: true
        });
    }
  
    function submitRecord(record) {
        return record.save({ enableSourcing: true, ignoreMandatoryFields: true });
    }

    function deleteRecord(recordType, recordId) {
        return record.delete({
        type: recordType,
        id: recordId
        });
    }

    function addDetailRecord(parentId, journalID, estado, detalle) {
      // Crea un nuevo registro de 'customrecord_ns_pe_ac_det'
      var newRecord = record.create({
        type: 'customrecord_ns_pe_ac_det'
      });

      newRecord.setValue({
        fieldId: 'custrecord_ns_pe_ac_det_parent',
        value: parentId
      });
      
      newRecord.setValue({
        fieldId: 'custrecord_ns_pe_ac_det_gen',
        value: journalID
      });
    
      newRecord.setValue({
        fieldId: 'custrecord_ns_pe_ac_det_estado',
        value: estado
      });
    
      newRecord.setValue({
        fieldId: 'custrecord_ns_pe_ac_det_detalle',
        value: detalle
      });
    
      // Guarda el nuevo registro
      var recordId = newRecord.save();
    
      // Verifica si el registro se guardó exitosamente
      if (recordId) {
        recordId
      } else {
        null;
      }
    }

    function getPeriodForLog(periodEndDate) {
        //log.debug('periodEndDate function', periodEndDate);

        var datosSearch = search.create({
            type: "accountingperiod",
            filters: [
                ["enddate", "on", periodEndDate],
                "AND",
                ["isyear", "is", "F"],
                "AND",
                ["isquarter", "is", "F"],
                "AND",
                ["isinactive", "is", "F"],
                "AND",
                ["isadjust", "is", "F"]
            ],
            columns: [
                search.createColumn({
                    name: "internalid",
                    sort: search.Sort.DESC,
                    label: "Internal ID"
                })
            ]
        });
/*
        recordlog = record.create({ type: LOGRECORD_ID });
            recordlog.setValue('custrecord_ns_subsidiary_log', paramSubsidi);
            /*if(periodname!='FY 2019'){
            recordlog.setValue('custrecord_ns_periodo_log', paramPeriodo);
        }
            recordlog.setValue('custrecord_ns_periodo_log', periodForLog);
            recordlog.setValue('custrecord_ns_status_log', "Procesando...");
            recordlog.setValue('custrecord_ns_report_log', "Procesando...");
            recordlog.setValue('custrecord_ns_book_log', "Asientos de cancelación " + periodname);
            id_log = recordlog.save();
            //log.debug('id_log', id_log);
*/
        datosSearch = datosSearch.run().getRange(0, 10);

        var idReturn;

        if (datosSearch != null && datosSearch != '') {
            var columns = datosSearch[0].columns;
            idReturn = datosSearch[0].getValue(columns[0]);
        }

        return idReturn;
    }

    function actualizaEstadoProceso(idRegistro, nuevoEstado, nuevoDetalle) {
      try {
  
        log.debug('Actualiza estado Proceso id:',idRegistro + ' - ' + nuevoEstado);
        // Cargar el registro de cancelación por el ID proporcionado
        var recordCancelacion = record.load({
          type: 'customrecord_ns_pe_asi_cierre',
          id: idRegistro
        });
  
        // Actualizar los campos "custrecord_ns_pe_estado" y "custrecord_ns_pe_detalle"
        recordCancelacion.setValue({
          fieldId: 'custrecord_ns_ac_estado',
          value: nuevoEstado
        });
  /*
        recordCancelacion.setValue({
          fieldId: 'custrecord_ns_pe_detalle',
          value: nuevoDetalle
        });
        */
  
        // Guardar los cambios realizados en el registro
        recordCancelacion.save();
  
        log.debug('Actualiza estado Proceso','Registro de cancelación actualizado exitosamente.');
      } catch (e) {
        log.debug('Actualiza estado Proceso','Error al actualizar el registro de cancelación: ' + e.message);
      }
    }


    function resetStatusProcess(internalId, deleteDetail)
    {

    //OBTENER REGISTRO DE NS CIERRE Y ACTUALIZAR ESTADO EN CABECERA Y DETALLE

    var recordTypeId = 'customrecord_ns_pe_asi_cierre';
    var detalleRecordTypeId = 'customrecord_ns_pe_ac_det';
    
    // Paso 1: Realizar la búsqueda en el recordtype principal
    var recordSearch = searchRecord(recordTypeId, [['internalid', 'is', internalId]]);


    // Paso 2: Verificar si se encontró un registro y actualizar el campo "custrecord_ns_ac_estado"
    if (recordSearch!=null && recordSearch.length > 0) {
        
        log.debug('Registros Busqueda', recordSearch.length + ' Id: ' + internalId);
        
        var principalRecord = loadRecord(recordTypeId, internalId);
        //principalRecord.setValue('custrecord_ns_ac_estado', estado_pendiente);
        //submitRecord(principalRecord);
        updateStatusProcess(principalRecord, estado_pendiente);

        //log.debug('Actualizar estado Cabecera', 1);
       
        // Paso 2: Iterar sobre los registros relacionados en la tabla hija y actualizar los campos necesarios
        var filtroDetalle = [['custrecord_ns_pe_ac_det_parent', 'is', internalId]];
        var detalleSearch = searchRecord(detalleRecordTypeId, filtroDetalle);

        if (detalleSearch && detalleSearch.length > 0) {
        for (var i = 0; i < detalleSearch.length; i++) {
            var detalleId = detalleSearch[i].id;
            if (deleteDetail!=1)
            {
              log.debug('Actualizar detalle', detalleSearch.length);
              var detalleRecord = loadRecord(detalleRecordTypeId, detalleId);
              //detalleRecord.setValue('custrecord_ns_pe_ac_det_gen', null);
              //detalleRecord.setValue('custrecord_ns_pe_ac_det_estado', estado_pendiente);
              //detalleRecord.setValue('custrecord_ns_pe_ac_det_detalle', '');
              //submitRecord(detalleRecord);
              updateDetailStatusProcess(record,null, estado_pendiente,null);
            }
            else
            {
                //SI LA CONSTANTE PROCESO_RESET_DETALLE_ELIIMAR=1 SE ELIMINAN LOS REGISTROS DE DETALLE
                log.debug('Eliminar detalle', detalleSearch.length);
                deleteRecord(detalleRecordTypeId, detalleId);
            }
          }
        }
    }
    else
    {
        log.debug('Resultado busqueda:', 'No se encontraron Registros ' + internalId);
    }
  };

    function updateStatusProcess(record, estado)
    {

      record.setValue('custrecord_ns_ac_estado', estado);
          submitRecord(record);
    };

  function updateDetailStatusProcess(record, astoRel, estado, detalle)
  {
    record.setValue('custrecord_ns_pe_ac_det_gen', astoRel);
    record.setValue('custrecord_ns_pe_ac_det_estado', estado);
    record.setValue('custrecord_ns_pe_ac_det_detalle', detalle);
    submitRecord(record);
    /*

    record.setValue({
      fieldId: 'custrecord_ns_estado', // ID del campo a actualizar
      value: estado // Nuevo valor del campo
      //value: null
    });

    if (urlLog!='undefined' &&  urlLog!=null)
    {
      record.setValue({
        fieldId: 'custrecord_ns_detalle',
        value: urlLog
        //value: '<a href="' + urlPrefix + fileAux.url + '">' + 'Descargar' + '</a>'
      });
    }

    if (astoRel!='undefined' && astoRel!=null)
    {
      record.setValue({
        fieldId: 'custrecord_ns_asiento_rel',
        value: astoRel
        //value: '<a href="' + urlPrefix + fileAux.url + '">' + 'Descargar' + '</a>'
      });
      
    }

    var updatedRecordId = record.save({
      enableSourcing: true,
      ignoreMandatoryFields: false
    });

  return updatedRecordId;
  */

  

  function updateDetailRecord(recordId, journalID, estado, detalle) {
    // Carga el registro existente de 'customrecord_ns_pe_ac_det' por su ID
    var existingRecord = record.load({
      type: 'customrecord_ns_pe_ac_det',
      id: recordId
    });
  
    // Establece los nuevos valores para los campos del registro
    existingRecord.setValue({
      fieldId: 'custrecord_ns_pe_ac_det_gen',
      value: journalID
    });
  
    existingRecord.setValue({
      fieldId: 'custrecord_ns_pe_ac_det_estado',
      value: estado
    });
  
    existingRecord.setValue({
      fieldId: 'custrecord_ns_pe_ac_det_detalle',
      value: detalle
    });
  
    // Guarda el registro actualizado
    var updatedRecordId = existingRecord.save();
  
    // Verifica si el registro se actualizó exitosamente
    if (updatedRecordId) {
      return updatedRecordId;
    } else {
      return null;
    }
  }


    /*

  //2. OBTENER REGISTRO DE NS DETALLE CIERRE Y ACTUALIZAR ESTADO
  var searchName = 'customrecord_ns_pe_asi_cierre';

  // Crea el objeto de búsqueda
  var mySearch = search.create({
    type: searchName,
    //columns: [], // Define las columnas que deseas recuperar en la consulta
    columns: [
    'recordname', //NAME
    'custrecord_ns_ac_subsidiary', //SUBSIDIARIA
    'custrecord_ns_ac_anio', //ANIO
    'custrecord_ns_ac_estado',//ESTADO (ACTUALIZAR)

  ],

    filters: [
      ['recordid', 'anyof', [internalId]], // Filtra por el campo 'custrecord_ns_pe_parent' usando un valor específico
    ],
  });

  // Ejecuta la búsqueda y obtén los resultados
  var searchResults = mySearch.run().getRange({
    start: 0,
    end: 1, // Define la cantidad máxima de resultados que deseas obtener
  });

  //var salir=false;
/*
   // CADA REGISTRO ES UN ITEM DE LA SECUENCIA DEL PROCESO DE CANCELACION
   searchResults.forEach(function (result) {
    {
      var idSecuencia=result.id;
      var internalId=result.getValue({name: 'custrecord_ns_pe_parent'});
      var numero=result.getValue({name: 'custrecord_ns_num'});
      var nsDetalle=result.getValue({name: 'custrecord156'}); //id de secuencia a procesar
      var nsGeneracionAuto=result.getValue({name: 'custrecord157'});
      var nsEstado=result.getValue({name: 'custrecord_ns_estado'});
      var nsAsientoRel=result.getValue({name: 'custrecord_ns_asiento_rel'});
      var nsParent=result.getValue({name: 'custrecord_ns_pe_parent'});
      var nsDetalleValidacion=result.getValue({name: 'custrecord_ns_detalle'});             

      log.debug('Reset Status', idSecuencia + ' - ' + numero + ' - ' + nsDetalle );

      

      // Cargar el registro para actualizarlo
      var secuenciaRecord = record.load({
      type: 'customrecord_ns_ac_detalle',
      id: idSecuencia
      });

      actualizaEstadoProceso(estado_pendiente, secuenciaRecord, '', '');

      if(PROCESO_RESET_STATUS_DELETE_JOURNALS==1 && nsAsientoRel!=null)
      {
        log.debug('Reset Status - Eliminar Journal Relacionado', nsAsientoRel);
        var estadoEliminacion=libjournal.eliminarJournal(nsAsientoRel);
        
      }

    }
  });
  */
    
};

  
  

    function obtenerSaldoCierre(cuentaOrigen, searchCierre)
    {
      //log.debug('obtenerSaldoCierre', searchCierre.length);
      //SE BUSCA LA CUENTA EN EL SEARCH DEL CIERRE
      //SI EXISTE SE RETORNA EL SALDO

      for (var i = 0; i < searchCierre.length; i++) {
        var result=searchCierre[i];
        var columns = result.columns;
        var idCuenta=result.getValue(columns[0]);
        var codigoCuenta=result.getValue(columns[1]);
        var saldo=result.getValue(columns[2]);
        var tipoCuenta=result.getValue(columns[3]);
        var nombreCuenta=result.getValue(columns[4]);    
        var saldoReturn=0;

        //log.debug('Cuenta Origen:' + cuentaOrigen, 'Cuenta Saldo Cierre: ' + idCuenta + ' - ' + codigoCuenta + ' - ' + saldo);

        if (cuentaOrigen==idCuenta)
        {
          //log.debug('Encontrado: ' + cuentaOrigen + ' ' + codigoCuenta, saldo);
          saldoReturn=saldo;
          return saldoReturn;
        }
      }

      return saldoReturn;

    }

    function procesaExisteCuentaOrigen(searchConfig, idCuentaSaldo)
    {
      var encontrada=false;
      for (var i = 0; i < searchConfig.length; i++) {
            var result=searchConfig[i];
            var columns = result.columns;
            var idCuenta=result.getValue(columns[0]);
            var nombreCuenta=result.getValue(columns[1]);
            if (idCuenta==idCuentaSaldo)
            {
              return true;
            }
      }
      return false;
    }      

      return {
        execute: execute
      };
    
    });