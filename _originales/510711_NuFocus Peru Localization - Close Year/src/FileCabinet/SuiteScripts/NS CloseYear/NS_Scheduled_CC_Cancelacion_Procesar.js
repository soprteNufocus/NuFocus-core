/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 * @NModuleScope SameAccount
 */
define(['N/file', 'N/record', 'N/runtime', 'N/search', 'N/task',"./ns_library_closeyear_journal_all"], 
  function(file, record, runtime, search, task, libjournal) {

        //CONSTANTES PARA FUNCIONAMIENTO DEL SCRIPT
        const PROCESO_INICIAR_PENDIENTE=1;//INICIA EL PROCESO A PARTIR DE EL ITEM DE LA SECUENCIA QUE SE ENCUENTRA EN ESTADO PENDIENTE
        const PROCESO_INICIAR_EN_ESTADO=1;//INDICA A PARTIR DE QUE ESTADO SE DEBE REINICIAR EL PROCESO
        const PROCESO_RESET_STATUS=0; //LIMPIA EL ESTADO DE LOS ITEMS DE LA SECUENCIA ANTES DE PROCESAR
        const PROCESO_RESET_STATUS_DELETE_JOURNALS=1;//ELIMINA PREVIAMENTE LOS JOURNALS RELACIONADOS AL RESETEAR EL STATUS
        const PROCESO_SOLO_CTAS_SALDO=1; //SOLO SE INCLUYEN LAS CUENTAS ORIGEN QUE POSEAN SALDO (TAMBIÉN SI SOLO SE VALIDAN CUENTAS CON SALDO)
        const PROCESO_SOLO_GENERA_AUTO=1; //SOLO CONTINUA CON LOS ITEMS DE LA SECUENCIA SI EL CAMPO GENERA_AUTOMATICO = TRUE
        const PROCESO_JOURNAL_APPROVALSTATUS=2;//ESTADO DE APROBACIÓN PARA EL JOURNAL (2=APROBADO)
        const PROCESO_CIERRE_COSTO_VENTA=1;//INDICA SI SE PROCESA EL CIERRE DE COSTO DE VENTAS
        
        const PROCESO_ACUMULA_SALDO_CIERRE=0; //INDICA QUE LOS SALDOS DE UN CIERRE SE ACUMULAN Y SE TRASLADAN AL SIGUIENTE PROCESO DE TIPO CIERRE (OBTIENE SALDO DEL JOURNAL ANTERIOR)
        const PROCESO_CONTINUA_ERROR=0;//INDICA QUE LA SECUENCIA CONTINUA EN CASO HAYA ERROR
        const PROCESO_GENERA_LOG_TXT_VALIDACION=1;//GENERA UN ARCHIVO TXT PARA EL PROCESO DE VALIDACION
        const PROCESO_GENERA_LOG_TXT_CANCELACION=1;//GENERA UN ARCHIVO TXT PARA LAS CANCELACIONES

        //EVALUAR SI SE AGREGA EN LA CONFIGURACION DE ASTO DE CANCELACION
        const PROCESO_CLOSING_JOURNAL_VALUE=false; //VALOR POR DEFAULT 
        const PROCESO_OPENING_JOURNAL_VALUE=false; //VALOR POR DEFAULT
        const PROCESO_CLOSING_JOURNAL_VALUE_LAST_ITEM=true; //VALOR EN ULTIMA LINEA DE PROCESO (CUENTA 59) 
        const PROCESO_OPENING_JOURNAL_VALUE_LAST_ITEM=true; //VALOR EN ULTIMA LINEA DE PROCESO (CUENTA 59)

        //CONSTANTES PARA SECUENCIA
        const secuencia_nro_validacion=0;
        const secuencia_nro_cierre_costo_ventas=1;


        //CONSTANTES PARA EL ESTADO DEL PROCESO
        const estado_pendiente=1;
        const estado_procesando=2;
        const estado_finalizado=3;
        const estado_error=4;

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

        

        //FUNCION PRINCIPAL
        function execute(context) {
          /**
           * 1. OBTENER SALDOS PARA CUENTAS DENTRO DEL PERIODO POR SUBSIDIARIA
           * 2. OBTENER SECUENCIA DE PROCESO DE CANCELACION
           * 3. ITERAR EN SECUENCIA Y PROCESAR SECUENCIA
           */
            
              try
              {

                idSubsidiaria = scriptObj.getParameter("custscript_ns_cl_subsi");
                idAnio = scriptObj.getParameter({ name: 'custscript_ns_cl_id_anio'});
                slparam2 = scriptObj.getParameter({ name: 'custscript_ns_cl_anio' });
                slparam4 = scriptObj.getParameter({ name: 'custscript_ns_cl_ultimo_period'});
                astocancId = scriptObj.getParameter({ name: 'custscript_ns_cl_asto_canc_id'});

                log.debug('Parametros: ', idSubsidiaria + ' - ' + idAnio + ' - ' + slparam2 + ' - ' + slparam4 + ' - ' + astocancId);
             
              }
            catch (e) {
                log.error('Error al obtener los parámetros:', e.message);
                return false;
            }
            
            //ACTUALIZAR ESTADO A PROCESANDO
            actualizaEstadoProceso(astocancId, estado_procesando, null);

            if (PROCESO_RESET_STATUS==1)
            {
              log.debug('Reset Status Secuencia', astocancId);
              resetStatusProcess(astocancId);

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

            //log.debug(subsidi + ' - ' + NroRuc + ' - ' + idAnio + ' - ' + currencyId );

            //OBTENER DATOS DE PERIODO
            //if (paramPeriodo != null && paramPeriodo != '') {
            var perLookup = search.lookupFields({
              type: search.Type.ACCOUNTING_PERIOD,
              id: idAnio,
              columns: ['periodname', 'startdate', 'enddate','internalid']
            });
            
            periodo = perLookup.periodname;
            periodstartdate = perLookup.startdate;
            periodenddate = perLookup.enddate;
            periodname = periodo;
            periodid = perLookup.internalid;
            periodid = periodid[0].value;
             
					  //periodForLog = getPeriodForLog(periodenddate);
           periodForLog = slparam4
            log.debug('periodid', periodid);
					  log.debug('periodForLog', periodForLog);

				//}
            //OBTENER 

            //1. OBTENER CUENTAS PARA EL CIERRE
            //SE DEBE OBTENER LA RELACIÓN DE CUENTAS CON SALDO (CIERRE) FILTRADAS POR AÑO  Y POR SUBSIDIARIA, ORDENADAS POR LA CUENTA
            //FILTRAR POR PERIODO Y SUBSIDIARIA

            //filtrar por idperiodoinicio y idperiodofin
            var searchId = 'customsearch_ns_sf_cierre'; // ID del search 'customsearch_ns_sf_cierre'
            var cierreSeach = search.load({
            id: searchId
            });
                    
            var filters = cierreSeach.filters; //reference Search.filters object to a new variable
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
            filters.push(filterTwo); //add the filter using .push() method*/

            var filterThree = search.createFilter({ //create new filter
              name: 'subsidiary',
              operator: search.Operator.ANYOF,
              values: idSubsidiaria
            });
            filters.push(filterThree);      
            
            /*COMENTADO 15/01/2024*/
            // EJECUTAR SEARCH
            /*var cierreSearchResult = cierreSeach.run().getRange({
              start: 0,
              end: 1000 // Ajusta el número máximo de resultados que deseas obtener
              });              */
              
            // PROCESAR RESULTADOS
            /*var contenido = "";
            var cantidadRegistrosSaldo=cierreSearchResult.length;*/

            /*FIN COMENTADO 15/01/2024*/


            //log.debug('PRINCIPAL - Cantidad registros Saldos Cuenta:', cantidadRegistrosSaldo);              

            //2. OBTENER REGISTRO DE NS AC DETALLE Y ACTUALIZAR 
            var searchName = 'customrecord_ns_ac_detalle';

            // Crea el objeto de búsqueda
            var mySearch = search.create({
              type: searchName,
              //columns: [], // Define las columnas que deseas recuperar en la consulta
              columns: [
              'custrecord_ns_ac_nro', //NUMERO
              'custrecord_ns_ac_detalle', //NS DETALLE
              'custrecord_ns_ac_gen_aut', //NS GENERACION AUTOMATICA
              'custrecord_ns_ac_est',//ESTADO (ACTUALIZAR)
              'custrecord_ns_ac_asiento_rel', //NS ASIENTO RELACIONADO
              'custrecord_ns_ac_parent',//NS PARENT
              'custrecord_ns_ac_det', //DETALLE (ACTUALIZAR)
              'custrecord_ns_ac_motivo' //MOTIVO

            ],

              filters: [
                ['custrecord_ns_ac_parent', 'anyof', [astocancId]], // Filtra por el campo 'custrecord_ns_pe_parent' usando un valor específico
              ],
            });

            /*// Ordenar los resultados por el campo "custrecord_ns_orden" de forma ascendente
            search.sort(function(a, b) {
              var ordenA = a.getValue({ name: 'custrecord_ns_orden' });
              var ordenB = b.getValue({ name: 'custrecord_ns_orden' });
              return ordenA - ordenB;
            });*/

            
            // Agregar columna de ordenamiento
            mySearch.sortColumns = [
              search.createColumn({ name: 'custrecord_ns_ac_nro' }) // Ordenar por el campo 'custrecord_ns_num'
            ];
            

            // Ejecuta la búsqueda y obtén los resultados
            var searchResults = mySearch.run().getRange({
              start: 0,
              end: 50, // Definir la cantidad máxima de resultados que deseas obtener
            });

            var salir=false;
            var procesar=false;

            var itemsPorProceso=searchResults.length;
            var itemsProcesados=0; //ACUMULA LA CANTIDAD REGISTROS QUE SE HAN PROCESADO EN LA LLAMADA


            // CADA REGISTRO ES UN ITEM DE LA SECUENCIA DEL PROCESO DE CANCELACION
            var reproceso=false;
            searchResults.forEach(function (result) {
              {
                /*INICIO NUEVO AJUSTE 05/01/2024*/
                // EJECUTAR SEARCH
                var cierreSearchResult = cierreSeach.run().getRange({
                  start: 0,
                  end: 1000 // Ajusta el número máximo de resultados que deseas obtener
                  });              
                  
                // PROCESAR RESULTADOS
                var contenido = "";
                var cantidadRegistrosSaldo=cierreSearchResult.length;
                /*FIN DE NUEVO AJUSTE 05/01/2024*/


                
                
                var numero=result.getValue({name: 'custrecord_ns_ac_nro'});
                var detalle=result.getValue({name: 'custrecord_ns_ac_detalle'});
                var generaAutomatico= result.getValue({name: 'custrecord_ns_ac_gen_aut'});
                var estadoItemSecuencia= result.getValue({name: 'custrecord_ns_ac_est'});
                
                //SE ASUME QUE SI EL PRIMER ITEM SE ENCUENTRA EN UN ESTADO <> A PENDIENTE SE ESTÁ REPROCESANDO LA SECUENCIA
                log.debug('Item Nro.', numero);

                if (estadoItemSecuencia!=estado_pendiente && itemsProcesados==0)
                  reproceso=true;

                if (reproceso)
                {
                  //VALIDAR SI SE PUEDE REPROCESAR
                  if (PROCESO_INICIAR_PENDIENTE==1)
                  {
                    //BUSCA EL PRIMER ITEM DE LA SECUENCIA EN ESTADO PENDIENTE
                    //if (estadoItemSecuencia==PROCESO_INICIAR_EN_ESTADO)// || estadoItemSecuencia==estado_error)
                    if (estadoItemSecuencia==PROCESO_INICIAR_EN_ESTADO || estadoItemSecuencia==estado_error)
                    {
                      //BUSCA EL PRIMER ITEM EN ESTADO PENDIENTE
                      
                      procesar=true;
                      generaAutomatico=1;
                      log.debug('Reprocesar Procesar', 'Procesando Desde Pendiente o Error ' + numero + ' - ' + detalle);
                      reproceso=false;
                      
                    }
                  }
                }
                else
                {
                  //VALIDAR EL CAMPO GENERACION AUTOMATICA 
                  //PASA EN CASO DE LA VALIDACION DE CUENTAS
                  if (!generaAutomatico || numero==0) 
                  {
                    log.debug('Valida generaAutomatico: ' + generaAutomatico + ' - ' + numero);
                    //SOLO CONTINÚA EN CASO SEA EL PRIMER ITEM DE LA LLAMDA
                    if (itemsProcesados>0)
                    {
                      log.debug('Proceso: ' + 'Saliendo del proceso');
                      salir=true;
                    }

                    else
                    {
                      procesar=true;
                      generaAutomatico=1;
                    }
                  }
                }

                if (procesar && generaAutomatico)
                {
                  if (salir){
                    return;
                  }

                  var isOpeningJournal=false;
                  var isClosingJournal=false;

                  //if (generaAutomatico==1 || generaAutomatico!=1 && PROCESO_SOLO_GENERA_AUTO==0)
                  //{
                    if (numero==itemsPorProceso)
                    {
                      isClosingJournal=PROCESO_CLOSING_JOURNAL_VALUE_LAST_ITEM;
                      isOpeningJournal=PROCESO_OPENING_JOURNAL_VALUE_LAST_ITEM;
                      
                    }

                    log.debug('Item de Proceso', numero + ' de ' + itemsPorProceso + ' - ' + isClosingJournal + ' - ' + isOpeningJournal);


                    var resultado=ProcesarSecuencia(idSubsidiaria, periodenddate, periodForLog, currencyId, PROCESO_JOURNAL_APPROVALSTATUS, isClosingJournal, isOpeningJournal, result, cierreSearchResult);
                    itemsProcesados+=1;

                    log.debug('Resultado ProcesarSecuencia: ' + ' Estado Proceso: ' + resultado);

                    
                    //EN CASO EL ITEM TENGA ERROR SE SUSPENDE EL PROCESO
                    if (resultado==estado_error && PROCESO_CONTINUA_ERROR!=1)
                    {
                      
                      salir=true;
                    }

                    log.debug('evalua resultado. Resultado porceso:', resultado + ' -  salir: ' + salir);
                    
                  //}
                //else
                  //{
                  //  salir=true;
                  //}
              }

            }
          });

          actualizarEstadoProcesoFinal(astocancId);
    }
  

    //RECIBE RECORD DETALLE DE LA SECUENCIA DE ASIENTOS A PROCESAR 
    function ProcesarSecuencia(idSubsidiaria, fecha, idPeriodo, idMoneda, approvalValue, isClosingJournal, isOpeningJournal, secuenciaRecord, cierreSearchResult)
    {
      var resultadoProceso=estado_procesando;
      var motivoProceso='';

      
      
      //OBTENER LOS VALORES DE LOS CAMPOS DEL ITEM DE LA SECUENCIA A PROCESAR
      var idSecuencia=secuenciaRecord.id;
      var internalId=secuenciaRecord.getValue({name: 'custrecord_ns_ac_parent'});
      var numero= parseInt(secuenciaRecord.getValue({name: 'custrecord_ns_ac_nro'}));
      var nsDetalle=secuenciaRecord.getValue({name: 'custrecord_ns_ac_detalle'}); //id de secuencia a procesar
      var nsGeneracionAuto=secuenciaRecord.getValue({name: 'custrecord_ns_ac_gen_aut'});
      var nsEstado=secuenciaRecord.getValue({name: 'custrecord_ns_ac_est'});
      var nsAsientoRel=secuenciaRecord.getValue({name: 'custrecord_ns_ac_asiento_rel'});
      var nsParent=secuenciaRecord.getValue({name: 'custrecord_ns_ac_parent'});
      var nsDetalleValidacion=secuenciaRecord.getValue({name: 'custrecord_ns_ac_det'});      
      var nsMotivo= secuenciaRecord.getValue({name: 'custrecord_ns_ac_motivo'});         

      var memo= 'Cancelación - ' + nsDetalle;

      //CONFIGURAR EL SEARCH PARA LAS CUENTAS CONFIGURADAS 
      //EN CASO EL NRO DE SECUENCIA SEA=1 NO SE FILTRA (VALIDACIÓN DE CUENTAS)
      var stringContentReport='';
      var lineaSaldoAcumulado=''; //SE ALMACENA PARA INCIAR EN SIGUIENTE SECUENCIA CON MONTOS INVERTIDOS

      //SI NRO= 0 ES VALIDACION
      switch(numero)
      {
        case secuencia_nro_validacion:
          {
            // Proceso para valor igual a 1
          //OBTENER LA RELACIÓN DE CUENTAS CONFIGURADAS POR SUBSIDIARIA, ORDENADAS POR LA CUENTA ORIGEN (ID)
          // Realizar una búsqueda de registros del tipo 'customrecord_ns_pe_config_as_canc'
          // Crea el objeto del search
          
          var searchId2 = 'customsearch_ns_cuentas_config'; // ID del search 'customsearch_ns_sf_cierre'
          var mySearch2 = search.load({
          id: searchId2
          });                                          
            
          // EJECUTAR EL SEARCH
          var searchResult2 = mySearch2.run().getRange({
            start: 0,
            end: 1000 // Ajusta el número máximo de resultados que deseas obtener
            });              
            
          // PROCESAR RESULTADOS
          var contenido2 = "";
          var cantidadRegistrosSaldo2=searchResult2.length;
          //log.debug('Cantidad registros Cuentas Saldo:', cantidadRegistrosSaldo2);        
                  
          for (var i = 0; i < cierreSearchResult.length; i++) {
            var result=cierreSearchResult[i];
            var columns = result.columns;
            var idCuenta=result.getValue(columns[0]);
            var codigoCuenta=result.getValue(columns[1]);
            var saldo=result.getValue(columns[2]);
            var tipoCuenta=result.getValue(columns[3]);
            var nombreCuenta=result.getValue(columns[4]);

            //contenido= idCuenta + ' - ' + codigoCuenta + ' - ' + saldo + ' - ' + tipoCuenta + ' - ' + nombreCuenta;
            //BUSCAR CUENTA SALDO EN CONDIGURACION DE CANCELACION
            //log.debug('Buscando cuenta en configuracion', idCuenta + ' ' + nombreCuenta)
            if(PROCESO_SOLO_CTAS_SALDO==0 || (PROCESO_SOLO_CTAS_SALDO==1 && saldo!=0))
            {
              var encontrada=procesaExisteCuentaOrigen(searchResult2, idCuenta);
              var stringLine='';
              
              if (!encontrada)
              {
                stringLine=codigoCuenta + '|' + nombreCuenta + '|' + saldo + '|' + 'NO CONFIGURADA' + '|\n';
                log.debug('Resultado de búsqueda:', stringLine);
                stringContentReport+=stringLine;
                motivoProceso='Existen cuentas no configuradas';
              }
          }              
        } 
          //log.debug('Validacion');
            break;
          }
        case secuencia_nro_cierre_costo_ventas:
          {
            debe_acum=0;
            haber_acum=0;

            if (PROCESO_CIERRE_COSTO_VENTA==1)
            {

              log.debug('Ingreso a Cierre Costo de Ventas');
              var row = []; // Fila actual
              matrix=[];

              //ESTE ES EL CASO DEL ITEM  "(00) CIERRE DE COSTO DE VENTAS"
              //EL ASIENTO SE GENERA DE LA SIGUIENTE MANERA
              //SE OBTIENEN LOS SALDOS PARA TODAS LAS CUENTAS DE ORIGEN
              //EL DETALLE DEL ASIENTO SERÁ LA INVERSIÓN DEL SALDO OBTENIDO (NEGATIVO=DEBE / POSITIVO=HABER)
              //OBTENER CABECERA DEL NS CONFIGURACION AC SEGUN nsDetalle
              //NS CONFIGURACION AC - CAMPO: name
              //EVALUAR SI SE CAMBIA PARA BUSCAR POR EL ID DE NS CONFIGURACION AC (CABECERA), PARA ELLO SE TENDRÍA QUE AGREGAR EL CAMPO RELACIONADO EN NS ASIENTOS DE CANCELACION
              log.debug('nsDetalle',nsDetalle);
              var filters = [
                ['name', 'is', nsDetalle]
              ];

              var searchCabe = search.create({
                type: 'customrecord_ns_pe_config_as_canc',
                filters: filters,
                columns: [
                  search.createColumn({ name: 'internalid'}),
                  search.createColumn({ name: 'custrecord_ns_cuenta_dest'}),
                  search.createColumn({ name: 'name' }), 
                  search.createColumn({ name: 'custrecord_ns_depart' }), 
                  search.createColumn({ name: 'custrecord_ns_class' }),
                  search.createColumn({ name: 'custrecord_ns_ubicacion' })
                ]
              }).run();

              var searchResults = searchCabe.getRange({ start: 0, end: 1000 }); // Obtener el rango de resultados
              log.debug('searchResults',searchResults);

              if (searchResults.length>0)
              {
                //OBTENER DATOS DE CABECERA

                var departamento=searchResults[0].getValue({name: 'custrecord_ns_depart'});
                var clase=searchResults[0].getValue({name: 'custrecord_ns_class'});
                var ubicacion =searchResults[0].getValue({name: 'custrecord_ns_ubicacion'});
                var departamentoText=searchResults[0].getText({name: 'custrecord_ns_depart'});
                var claseText=searchResults[0].getText({name: 'custrecord_ns_class'});
                var ubicacionText=searchResults[0].getText({name: 'custrecord_ns_class'});

                //EXISTEN CUENTAS DETALLE PARA PROCESAR

                //LOG PARA SALDO ANTERIOR 
                //log.debug('Saldo Anterior Global: ', g_CuentaDestinoId + ' - ' + g_CuentaDestino + ' - ' + g_SaldoCuentaDestino + ' - ' + g_Debe_ant + ' - ' + g_Haber_ant + ' - ' + departamentoText + ' - ' + claseText + ' - ' + ubicacionText);

                //LINEA DE ACUMULADOS PARA LA SIGUIENTE CUENTA

                var result = searchResults[0];

                //OBTENER VALORES PARA LA BUSQUEDA DEL DETALLE DE CONFIGURACION
                var nsParentId=result.getValue({name: 'internalid'});
                cuentaDestinoId=result.getValue({name: 'custrecord_ns_cuenta_dest'});
                cuentaDestino=result.getText({name: 'custrecord_ns_cuenta_dest'});

                log.debug('Cuenta Destino: ', cuentaDestinoId + ' - ' + cuentaDestino);

                //OBTENER DETALLE DE CONFIGURACION AC
                //FILTRAR POR NS PARENT
              
                var filters = [
                  ['custrecord_ns_pe_parent_config', 'is', nsParentId]
                ];
              
                /**if (currentRecordId) {
                  filters.push('AND', ['internalid', 'noneof', currentRecordId]);
                }*/

                var duplicates = search.create({
                  type: 'customrecord_ns_pe_config_as_canc_det',
                  filters: filters,
                  columns: [
                    search.createColumn({ name: 'custrecord_ns_pe_parent_config'}),
                    search.createColumn({ name: 'custrecord_ns_cuenta_rel' }) 
                  ]
                }).run();

                var searchResults2 = duplicates.getRange({ start: 0, end: 1000 }); 

                //log.debug('')

                log.debug('Search Detalle Result Count: ', searchResults2.length); //CUENTAS ORIGEN RELACIONADAS

                //ITERAN ENTRE LAS CUENTAS DE ORIGEN
                //BUSCAR SI CADA CUENTA EXISTE EN EL SEARCH DE SALDOS (BALANCE)
                if (searchResults2.length>0)
                {
                  for (var i = 0; i < searchResults2.length; i++) {
                    
                    //INCIALIZAR DEBE Y HABER PARA LA LINEA ACTUAL
                    var debe=0;
                    var haber=0;

                    var result=searchResults2[i];
                    
                    //OBTENER CUENTA DE ORIGEN Y DESTINO
                    cuentaOrigen=result.getText({ name: 'custrecord_ns_cuenta_rel' });
                    cuentaOrigenId=result.getValue({ name: 'custrecord_ns_cuenta_rel' });
                    cuentaDestinoParent=result.getText({ name: 'custrecord_ns_pe_parent_config' });
                    cuentaDestinoParentId=result.getValue({ name: 'custrecord_ns_pe_parent_config' });

                    saldoCuenta= obtenerSaldoCierre(cuentaOrigenId, cierreSearchResult);

                    if (saldoCuenta != 0)
                    {
                      log.debug('Encontrado en Cierre:', cuentaOrigenId + ' - ' + cuentaOrigen + ' - ' + saldoCuenta  + ' - '  + debe_acum + ' - ' + haber_acum);

                      //SE INVIERTEN LOS SALDOS
                      if (saldoCuenta>0)
                      {
                        //SI EL SALDO ES POSITIVO SE COLOCA EN HABER
                        haber=Math.abs(saldoCuenta);
                        haber_acum+=haber;
                      }
                      else
                      {
                        //SI EL SALDO ES NEGATIVO SE COLOCA EN DEBE
                        debe=Math.abs(saldoCuenta);
                        debe_acum+=debe;
                      }

                      log.debug('Encontrado en Cierre2:', cuentaOrigenId + ' - ' + cuentaOrigen + ' - ' + saldoCuenta  + ' - '  + debe_acum + ' - ' + haber_acum);


                      //SE ACUMULAN LOS SALDOS QUE IRÁN A LA CUENTA DE DESTINO (PARA EL ASIENTO ACTUAL)

                      saldoCuentaAcumulado=parseFloat(saldoCuentaAcumulado) + parseFloat(saldoCuenta);

                      var filaAsiento=cuentaOrigenId, cuentaOrigen, debe,haber;
                      //row.push(filaAsiento);
                      row.push(cuentaOrigenId);
                      row.push(cuentaOrigen);
                      row.push(debe);
                      row.push(haber);
                      row.push(memo);
                      row.push(departamento);
                      row.push(clase);
                      row.push(ubicacion);
                      matrix.push(row);     
                      row=[];

                      stringContentReport+=cuentaOrigenId + '|' + cuentaOrigen + '|' + debe + '|' + haber  + '|' + departamentoText+ '|' + claseText + '|' + ubicacionText + '|\n';

                    }

                  }

                log.debug('Matrix data ', matrix); 
                var idPeriodox = parseInt(idPeriodo, 10);
                if (matrix!=null && matrix.length>0)
                {
                  log.debug('Fin Cierre Costo Ventas', 'Debe: ' + debe_acum + ' Haber: ' + haber_acum);
                  if (debe_acum==haber_acum)
                  {
                    try
                    {
                      nsAsientoRel = libjournal.crearJournal(idSubsidiaria, fecha, idPeriodox, memo, idMoneda, approvalValue, isClosingJournal, isOpeningJournal, matrix);
                      g_AstoCancAnt=nsAsientoRel;
                      log.debug('Journal ID: ', g_AstoCancAnt);
                      resultadoProceso=estado_finalizado;
                    }
                    catch(error)
                    {
                      resultadoProceso=estado_error;
                      motivoProceso=error.message;
                    }
                  }
                  else
                  {
                    resultadoProceso=estado_error;
                    motivoProceso='El Asiento no Cuadra - no se genereó Journal';
                  }
                  
                }


            }
          }
          else
          {
            resultadoProceso=estado_error;
            motivoProceso='No Existen Cuentas - No se genera Journal';
          }
        }
        else
        {
          resultadoProceso=estado_error;
          motivoProceso='No Existen Cuentas - No se genera Journal';
        }

          //LIMPIAR SALDOS ACUMULADOS (NO SE ACUMULAN PARA EL PROCESO REGULAR)
          g_AstoCancAnt=null;
          g_CuentaDestino=null;
          g_CuentaDestinoId=null;
          g_DH_ant=null;
          g_Debe_ant=0;
          g_Haber_ant=0;
          g_Debe_ant=0;
          g_Haber_ant=0;
          g_SaldoAcumSecuencia=0;
          g_SaldoCuentaDestino=0;
          g_debe_acum_cierre=0;
          g_haber_acum_cierre=0;
          g_saldo_acum_cierre=0;
          saldoCuentaAcumulado=0;
          cuentaDestinoId=null;
          cuentaOrigenId=null;
          debe=0;
          haber=0;
          debe_acum=0;
          haber_acum=0;
          debe_anterior=0;
          haber_anterior=0;
          
          matrix=[];
          row=[];
          

          break;
        }
        default:
          {          
              //OBTENER CUENTA ORIGEN Y CUENTAS DE DESTINO A PROCESAR
          //SOLO SE PROCESA SI EL VALOR "GENERAUTOMÁTICO" ES TRUE 8SE CONTROLA DESDE LA LLAMADA A ESTA FUNCIÓN)
          //if (nsGeneracionAuto==1)
          //{
            var row = []; // Fila actual

            //log.debug('Ns Parent: ', nsParent);
            //log.debug('Ns Detalle ', nsDetalle)

            //OBTENER CABECERA DEL NS CONFIGURACION AC SEGUN nsDetalle
            //NS CONFIGURACION AC - CAMPO: name
            //EVALUAR SI SE CAMBIA PARA BUSCAR POR EL ID DE NS CONFIGURACION AC (CABECERA), PARA ELLO SE TENDRÍA QUE AGREGAR EL CAMPO RELACIONADO EN NS ASIENTOS DE CANCELACION
            var filters = [
              ['name', 'is', nsDetalle]
            ];

            var searchCabe = search.create({
              type: 'customrecord_ns_pe_config_as_canc',
              filters: filters,
              columns: [
                search.createColumn({ name: 'internalid'}),
                search.createColumn({ name: 'custrecord_ns_cuenta_dest'}),
                search.createColumn({ name: 'name' }), 
                search.createColumn({ name: 'custrecord_ns_depart' }), 
                search.createColumn({ name: 'custrecord_ns_class' }),
                search.createColumn({ name: 'custrecord_ns_ubicacion' })
              ]
            }).run();

            var searchResults = searchCabe.getRange({ start: 0, end: 1000 }); // Obtener el rango de resultados

            if (searchResults.length>0)
            {
              //OBTENER DATOS DE CABECERA

              var departamento=searchResults[0].getValue({name: 'custrecord_ns_depart'});
              var clase=searchResults[0].getValue({name: 'custrecord_ns_class'});
              var ubicacion =searchResults[0].getValue({name: 'custrecord_ns_ubicacion'});
              var departamentoText=searchResults[0].getText({name: 'custrecord_ns_depart'});
              var claseText=searchResults[0].getText({name: 'custrecord_ns_class'});
              var ubicacionText=searchResults[0].getText({name: 'custrecord_ns_class'});

              //EXISTEN CUENTAS DETALLE PARA PROCESAR

              //LOG PARA SALDO ANTERIOR 
              log.debug('Saldo Anterior Global: ', g_CuentaDestinoId + ' - ' + g_CuentaDestino + ' - ' + g_SaldoCuentaDestino + ' - ' + g_Debe_ant + ' - ' + g_Haber_ant + ' - ' + departamentoText + ' - ' + claseText + ' - ' + ubicacionText);

              //OBTENER JOURNAL DE PROCESO ANTERIOR DE SECUENCTA - SI EXISTE
              //if (g_AstoCancAnt!=null && PROCESO_ACUMULA_SALDO_CIERRE==1)
              if (PROCESO_ACUMULA_SALDO_CIERRE==1)
              {
                // ID interno del Journal que estás buscando
                var journalID = g_AstoCancAnt;

                // Carga el Journal por su ID interno
                var journal = record.load({
                  type: record.Type.JOURNAL_ENTRY,
                  id: journalID,
                  isDynamic: true // isDynamic: true si se necesita editar el Journal
                });

                // Verifica si se encontró el Journal
                if (!journal) 
                {
                  log.debug('Error:', 'El Journal con ID ' + journalID + ' no se encontró.');
                } 
                else {
                  // Obtiene el número de líneas de detalle del Journal
                  var numLines = journal.getLineCount({
                    sublistId: 'line'
                  });

                  // Variables para almacenar el debe y haber de la cuenta específica
                  var debe_anterior = 0;
                  var haber_anterior = 0;

                  // ID interno de la cuenta que se está buscando
                  var cuentaID = g_CuentaDestinoId;

                  // Itera a través de las líneas de detalle para buscar la cuenta específica y obtener su debe y haber
                  for (var i = 0; i < numLines; i++) {
                    var accountId = journal.getSublistValue({
                      sublistId: 'line',
                      fieldId: 'account',
                      line: i
                    });

                    if (accountId === cuentaID) {
                      debe_anterior += parseFloat(journal.getSublistValue({
                        sublistId: 'line',
                        fieldId: 'debit',
                        line: i
                      })) || 0;

                      haber_anterior += parseFloat(journal.getSublistValue({
                        sublistId: 'line',
                        fieldId: 'credit',
                        line: i
                      })) || 0;
                    }
                  }

                  log.debug('Obtiene Saldo desde Journal', 'True');
                  log.debug('Debe de la cuenta: ' + g_CuentaDestinoId + ' - ' + g_CuentaDestino , debe_anterior);
                  log.debug('Haber de la cuenta: ' + g_CuentaDestinoId + ' - ' + g_CuentaDestino , haber_anterior);
                }
              }
              else
              {
                //debe_anterior=0;
                //haber_anterior=0;

                //OBTENER SALDO DESDE BUSQUEDA DE CUENTA (NO SE OBTIENE DE JOURNAL ANTERIOR)

                log.debug('Obtiene Saldo desde Journal', 'False');
              }

              
              //LINEA DE ACUMULADOS PARA LA SIGUIENTE CUENTA

              var result = searchResults[0];

              //OBTENER VALORES PARA LA BUSQUEDA DEL DETALLE DE CONFIGURACION
              var nsParentId=result.getValue({name: 'internalid'});
              cuentaDestinoId=result.getValue({name: 'custrecord_ns_cuenta_dest'});
              cuentaDestino=result.getText({name: 'custrecord_ns_cuenta_dest'});

              log.debug('Cuenta Destino: ', cuentaDestinoId + ' - ' + cuentaDestino);

              //OBTENER DETALLE DE CONFIGURACION AC
              //FILTRAR POR NS PARENT
            
              var filters = [
                ['custrecord_ns_pe_parent_config', 'is', nsParentId]
              ];
             
              /**if (currentRecordId) {
                filters.push('AND', ['internalid', 'noneof', currentRecordId]);
              }*/

              var duplicates = search.create({
                type: 'customrecord_ns_pe_config_as_canc_det',
                filters: filters,
                columns: [
                  search.createColumn({ name: 'custrecord_ns_pe_parent_config'}),
                  search.createColumn({ name: 'custrecord_ns_cuenta_rel' }) 
                ]
              }).run();

              var searchResults2 = duplicates.getRange({ start: 0, end: 1000 }); 

              //log.debug('')

              log.debug('Search Detalle Result Count: ', searchResults2.length); //CUENTAS ORIGEN RELACIONADAS

              var cuentaOrigen;
              var saldoCuenta=0;
              var saldoCuentaAcumulado=0;
              var debe_acum=0;
              var haber_acum=0;

              //LOG DE VARIABLES GLOBALES DE PARA ASIENTO ANTERIOR
              log.debug('Asto. Anterior: ', g_CuentaDestinoId + ' - ' + g_CuentaDestino + ' - ' + g_Debe_ant + ' - ' + g_Haber_ant + ' - ' + g_SaldoAcumSecuencia + ' - ' + g_SaldoCuentaDestino);
              log.debug('Asto. Anterior Journal: ', g_CuentaDestinoId + ' - ' + g_CuentaDestino + ' - ' + debe_anterior + ' - ' + haber_anterior + ' - ' + g_SaldoAcumSecuencia + ' - ' + g_SaldoCuentaDestino);

              //ITERAN ENTRE LAS CUENTAS DE ORIGEN
              //BUSCAR SI CADA CUENTA EXISTE EN EL SEARCH DE SALDOS (BALANCE)
            
              for (var i = 0; i < searchResults2.length; i++) {
                
                //INCIALIZAR DEBE Y HABER PARA LA LINEA ACTUAL
                var debe=0;
                var haber=0;

                var result=searchResults2[i];
                
                //OBTENER CUENTA DE ORIGEN Y DESTINO
                cuentaOrigen=result.getText({ name: 'custrecord_ns_cuenta_rel' });
                cuentaOrigenId=result.getValue({ name: 'custrecord_ns_cuenta_rel' });
                cuentaDestinoParent=result.getText({ name: 'custrecord_ns_pe_parent_config' });
                cuentaDestinoParentId=result.getValue({ name: 'custrecord_ns_pe_parent_config' });

                //SE ASUME QUE SI CUENTA DESTINO ANTERIOR ES IGUAL A LA CUENTA ORIGEN ACTUAL ES UN ASIENTO DE CIERRE DEL ASIENTO ANTERIOR EN LA SECUENCIA
                //ESTA CONFIGURACIÓN SE DA CON LOS ITEMS CON EL PREFIJO "CIERRE" DE LA CUENTA ORIGINAL 
                if (g_CuentaDestinoId == cuentaOrigenId && g_SaldoCuentaDestino!=0 && PROCESO_ACUMULA_SALDO_CIERRE==1)
                {
                    //AGREGAR ITEM AL ASIENTO
                    //SE AGREGARÁ LA CUENTA DESTINO AL INICIO DEL NUEVO ASIENTO
                    //SE DEBE SABER SI LA CUENTA A AGREGAR IRA AL DEBE O AL HACER
                    //EL MONTO VA A LA INVERSA 

                    //SE OBTIENE Y ASIGNA EL DEBE Y HABER DESDE LA CONSULTA DEL JOURNAL ASOCIADO EN EL ASIENTO ANTERIOR

                    log.debug('Agrega Linea Asto. Ant Journal', 'Debe Ant: ' + debe_anterior + ' Haber Ant: ' + haber_anterior + ' DH: ' + g_DH_ant);
                    

                    log.debug('Agrega Linea Asto. Ant Journal Acum', 'Debe Ant Acum: ' + g_debe_acum_cierre + ' Haber Ant Acum: ' + g_haber_acum_cierre + ' Saldo Acum: ' + g_saldo_acum_cierre);

                    //SE INVIERTE EL SENTIDO (DEBE / HABER)
                    if (PROCESO_ACUMULA_SALDO_CIERRE!=1)
                    {
                      g_debe_acum_cierre=debe_anterior;
                      g_haber_acum_cierre=haber_anterior;
                      //stringContentReport+=g_CuentaDestinoId + '|' + g_CuentaDestino + '|' + Math.abs(haber_anterior) + '|' + Math.abs(debe_anterior) + '|' + departamentoText+ '|' + claseText + '|' + ubicacionText + 'ANT' + '|\n';
                    }
                    else
                    {
                      //SE ACUMULAN LOS MONTOS EN VARIABLE GLOBAL DE CIERRE DE PROCESO
                      g_debe_acum_cierre+=debe_anterior;
                      g_haber_acum_cierre+=haber_anterior;
                      //g_saldo_acum_cierre= g_debe_acum_cierre - g_haber_acum_cierre;

                      
                    }

                    g_saldo_acum_cierre= g_debe_acum_cierre - g_haber_acum_cierre;
                    saldoCuentaAcumulado=g_saldo_acum_cierre//; * -1;

                    if (g_saldo_acum_cierre>0)
                    {
                        stringContentReport+=g_CuentaDestinoId + '|' + g_CuentaDestino + '|' + Math.abs(0) + '|' + Math.abs(g_saldo_acum_cierre) + '|' + departamentoText+ '|' + claseText + '|' + ubicacionText + 'ANT2' + '|\n';
                    }
                    else
                    {
                      stringContentReport+=g_CuentaDestinoId + '|' + g_CuentaDestino + '|' + Math.abs(g_saldo_acum_cierre) + '|' + Math.abs(0) + '|' + departamentoText+ '|' + claseText + '|' + ubicacionText + 'ANT3' + '|\n';
                    }

                    if (g_saldo_acum_cierre!=0)
                    {

                      row.push(g_CuentaDestinoId);
                      row.push(g_CuentaDestino);

                      if (g_saldo_acum_cierre>0)
                      {
                        row.push(Math.abs(0));
                        row.push(Math.abs(g_saldo_acum_cierre));
                      }
                      else
                      {
                        row.push(Math.abs(g_saldo_acum_cierre));
                        row.push(Math.abs(0));

                      }
                      row.push(memo);
                      row.push(departamento);
                      row.push(clase);
                      row.push(ubicacion);

                      matrix.push(row);
                    }
                    row=[];

                  }
                  else
                  {
                    
                    saldoCuenta= obtenerSaldoCierre(cuentaOrigenId, cierreSearchResult);

                    if (saldoCuenta != 0)
                    {
                      log.debug('Encontrado en Cierre:', cuentaOrigenId + ' - ' + cuentaOrigen + ' - ' + saldoCuenta);
    
                      //SE INVIERTEN LOS SALDOS
                      if (saldoCuenta>0)
                      {
                        //SI EL SALDO ES POSITIVO SE COLOCA EN HABER
                        haber=Math.abs(saldoCuenta);
                        haber_acum=+haber;
                      }
                      else
                      {
                        //SI EL SALDO ES NEGATIVO SE COLOCA EN DEBE
                        debe=Math.abs(saldoCuenta);
                        debe_acum=+debe;
                      }
    
                      //SE ACUMULAN LOS SALDOS QUE IRÁN A LA CUENTA DE DESTINO (PARA EL ASIENTO ACTUAL)
    
                      saldoCuentaAcumulado=parseFloat(saldoCuentaAcumulado) + parseFloat(saldoCuenta);
    
                      var filaAsiento=cuentaOrigenId, cuentaOrigen, debe,haber;
                      //row.push(filaAsiento);
                      row.push(cuentaOrigenId);
                      row.push(cuentaOrigen);
                      row.push(debe);
                      row.push(haber);
                      row.push(memo);
                      row.push(departamento);
                      row.push(clase);
                      row.push(ubicacion);
                      matrix.push(row);     
                      row=[];
    
                      stringContentReport+=cuentaOrigenId + '|' + cuentaOrigen + '|' + debe + '|' + haber  + '|' + departamentoText+ '|' + claseText + '|' + ubicacionText + '|\n';
    
                                 
    
                    }
                  }
                }

              //SALDO QUE SE COLOCARÁ EN EL ASIENTO ACTUAL - ESTE SALDO DEBE ACTUALIZAR EL SALDO GLOBAL ACUMULADO
              log.debug('Saldo Cuenta Acumulado: ', saldoCuentaAcumulado);

              //LINEA DE CUENTA DESTINO
              //SALDO ACUMULADO DENTRO DEL ASIENTO

              if(saldoCuentaAcumulado!=0)
              {
                //if(debe_acum - haber_acum > 0)
                if (saldoCuentaAcumulado < 0)
                {
                //SI EL SALDO ES POSITIVO VA AL HABER
                  haber_acum=Math.abs(saldoCuentaAcumulado);
                  debe_acum=0;
                  //g_DH_ant='H'
                }
                else
                {
                  //SI EL SALDO ES NEGATIVO VA AL DEBE
                  debe_acum=Math.abs(saldoCuentaAcumulado);
                  haber_acum=0;
                  //g_DH_ant='D'
                }

                saldoCuentaDestino=Math.abs(saldoCuentaAcumulado);

                row.push(cuentaDestinoId);
                row.push(cuentaDestino);
                row.push(debe_acum);
                row.push(haber_acum);
                row.push(memo);
                row.push(departamento);
                row.push(clase);
                row.push(ubicacion);
                matrix.push(row);
                row=[];

                //SE COLOCA EL MONTO ACUMULADO GLOBAL EN LA LINEA DE CANCELACIÓN (AQUI HAY QUE VALIDAR SI SE ACUMULA PARA LA IGUIENTE CANCELACION)

                log.debug('Linea Saldo Acum 33', cuentaDestinoId + '|' + cuentaDestino + '|' + debe_acum + '|' + haber_acum  + '|' + departamentoText+ '|' + claseText + '|' + ubicacionText + ' acum33');

                stringContentReport+=cuentaDestinoId + '|' + cuentaDestino + '|' + debe_acum + '|' + haber_acum  + '|' + departamentoText+ '|' + claseText + '|' + ubicacionText + ' acum33' + '|\n';

                //SOLO SE ALMACENA EN VARIABLE GLOBAL SI CUENTA DE ORIGEN ES DIFERENTE  A GUENTA DESTINO
                //SE ALMACENA EL SALDO EN VARIABLE GLOBAL
                g_CuentaDestinoId=cuentaDestinoId;
                g_CuentaDestino=cuentaDestino;
                g_Debe_ant=debe_acum;
                g_Haber_ant=haber_acum;
                g_SaldoCuentaDestino= g_Debe_ant - haber_acum;

                //g_DH_ant=''; // INDICA SI EL ACUMULADO FUE EL DEBE O HABER EN EL ASIENTO ANTERIOR
                //SE DEBE IR ACUMULANDO EN OTRA VARIABLE Y SUMAR EL ACUMULADO AL MONTO EN AMBAS LINEAS DE LA CANCELACIÓN
                log.debug('Linea saldo acumulado asignado a global:', g_Debe_ant + ' - ' + g_Haber_ant + ' - ' + g_SaldoCuentaDestino + ' - ' + lineaSaldoAcumulado + ' - ' + saldoCuentaDestino);

              }

              log.debug('Matrix: ', matrix.length);
              log.debug('ns asiento relacionado', nsAsientoRel);

              //ELIMINAR JOURNAL RELACIONADO
              if (nsAsientoRel!='')
              {
                //var estadoEliminacion=eliminarJournal(nsAsientoRel);
                var estadoEliminacion=libjournal.eliminarJournal(nsAsientoRel);
                if (estadoEliminacion==true)
                {
                  log.debug('Asiento Relacionado ' + nsAsientoRel + ' Eliminado');
                }
                else
                {
                  log.debug('Error al Eliminar el Asiento');
                }
            }
            else
            {
              log.debug('No existe asiento relacionado para eliminar');
            }

            //GUARDAR JOURNAL
            
            log.debug('Matrix data ', matrix); 
            var idPeriodox = parseInt(idPeriodo, 10);
            

            if (matrix!=null && matrix.length>0)
            {
              //if (Math.round(saldoCuentaDestino)>0)
              //{
                //if (debe_acum==haber_acum)
                //{
                  try
                  {
                    nsAsientoRel = libjournal.crearJournal(idSubsidiaria, fecha, idPeriodox, memo, idMoneda, approvalValue, isClosingJournal, isOpeningJournal, matrix);
                    g_AstoCancAnt=nsAsientoRel;
                    log.debug('Journal ID: ', g_AstoCancAnt);
                    resultadoProceso=estado_finalizado;
                    }
                  catch(error)
                  {
                    log.debug('Error al guardar Journal', error.message);
                    motivoProceso=error.message;
                    resultadoProceso=estado_error;
                  }
              //}
              //else
              //{
                //resultadoProceso=estado_error;
                //motivoProceso='El asiento no cuadra - no se genera el Journal ';
                //}
              //}
              //else
              //{
                //resultadoProceso=estado_error;
              //}
            }
            else
            {
              debe_anterior=0;
              haber_anterior=0;
              g_debe_acum_cierre=0;
              g_haber_acum_cierre=0;
              /*
              log.debug('Matrix', 'No Existen Cuentas - No se genera Journal');
              resultadoProceso=estado_error;
              motivoProceso='No Existen Cuentas - No se genera Journal';
              */
              log.debug('Matrix', 'No Existen Cuentas - No se genera Journal');
              resultadoProceso=estado_finalizado;
              motivoProceso='No Existen Cuentas - No se genera Journal';



            }

            //limpiar matrix
            matrix=[];

            }
            else
            {
              //NO EXISTEN CUENTAS DE ORIGEN
              //resultadoProceso=estado_pendiente;
              log.debug('Matrix', 'No Existen Cuentas de Origen - No se genera Journal');
              resultadoProceso=estado_error;
              motivoProceso='No Existen Cuentas - No se genera Journal';
              


            }
            
          //}
          //else
          //{
          //  log.debug('Secuencia Nro: ' + numero + ' NO SE PROCESA');
          // resultadoProceso=estado_pendiente;
          //}
          
          break;
        }
           
      }
      
      /*
      if (numero==secuencia_nro_validacion)
      {
          
      }
      else //PROCESO PARA ASIENTOS DE CANCELACIÓN
      {
          
      }*/
    

      //GENERAR ARCHIVO DE SECUENCIA DE PROCESO
      //log.debug('record id:' + idSecuencia);
      // Cargar el registro completo usando el ID
      var recordType = 'customrecord_ns_ac_detalle';
      var existingRecord = record.load({
      type: recordType,
      id: idSecuencia,
      isDynamic: false // Si el registro es estándar, utiliza isDynamic: false. Si es personalizado, utiliza isDynamic: true.
      });

      //SOLO SE GENERA ARCHIVO EN CASO HAYA LOG
      if ((stringContentReport!='' && PROCESO_GENERA_LOG_TXT_VALIDACION==1 && numero==secuencia_nro_validacion)  || (stringContentReport!='' && PROCESO_GENERA_LOG_TXT_CANCELACION==1 && numero>secuencia_nro_validacion ))
      {

        //resultadoProceso=false;

        log.debug(stringContentReport);

        // Obtener el ID de la carpeta de destino del archivo
        var folderId = scriptObj.getParameter({
          name: 'custscript_ns_filecabinet_id' // Reemplaza 'custscript_folder_id' con el nombre de tu parámetro
        });
      
        //log.debug(folderId);
        var urlPrefix='https://5091977-sb1.app.netsuite.com';
        // Crear un archivo
            
        var fileName='Asiento de Cancelacion - ' + nsDetalle + ' ' + NroRuc + '.txt';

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
                            details: 'FINALIZANDO SCHEDULED ASIENTO CANCELACION - ' + nsDetalle + ' FILE GENERADO CON ID: ' + fileId
                        });

                        var fileAux = file.load({
                          id: fileId
                      });

        var fileUrl=''
        if (fileUrl!=null)
         fileUrl= urlPrefix + fileAux.url;

      }


          /** ACTUALIZAR REGISTRO DE LA SECUENCIA DE ´PROCESO */
          // Actualizar los valores de los campos del registro

          //resultadoProceso=estado_finalizado;

          switch(numero)
          {
            case secuencia_nro_validacion:
              {
                if (stringContentReport=='')
                  resultadoProceso=estado_finalizado;
                else
                  resultadoProceso=estado_error;

                //actualizaEstadoProceso(estado_error, existingRecord, urlPrefix + fileAux.url,null);
                
                break;
              }
              default:
                {
                  log.debug(' actualizar detalle: ', resultadoProceso );
                  //actualizaEstadoProceso(estado_finalizado, existingRecord, urlPrefix + fileAux.url, nsAsientoRel);
                  break;
                }
          }

          log.debug('Actualiza Estado Proceso Detalle', resultadoProceso + ' - ' + existingRecord + ' - ' +  fileUrl + ' - ' + nsAsientoRel );

          actualizaEstadoDetalleProceso(resultadoProceso, existingRecord, fileUrl, nsAsientoRel, motivoProceso);
              
          /**LOG DEL TXT */
          log.debug({
            title: 'File Url',
            details: fileUrl
          });

          return resultadoProceso;

          /**else
          {
            actualizaEstadoProceso(estado_finalizado, existingRecord, '');
            return resultadoProceso;
          };*/
/**LOG DEL SCHEDULED 
                record.submitFields({
                    type: LOGRECORD_ID,
                    id: id_log,
                    values: { custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T' }
                });
                record.submitFields({
                    type: LOGRECORD_ID,
                    id: id_log,
                    values: { custrecord_ns_status_log: 'Generated' }
                });
                record.submitFields({
                    type: LOGRECORD_ID,
                    id: id_log,
                    values: { custrecord_ns_report_log: fileName }
                });  
                */              

/**
  // Obtener la URL del archivo guardado
  var fileUrl = file.load({
    id: fileId
  }).url;*/
    
        //log.debug('URL del archivo:', fileUrl);

}

function resetStatusProcess(astocancId)
{
  try
  {
  //2. OBTENER REGISTRO DE NS AC DETALLE Y ACTUALIZAR 
  var searchName = 'customrecord_ns_ac_detalle';

  // Crea el objeto de búsqueda
  var mySearch = search.create({
    type: searchName,
    //columns: [], // Define las columnas que deseas recuperar en la consulta
    columns: [
    'custrecord_ns_ac_nro', //NUMERO
    'custrecord_ns_ac_detalle', //NS DETALLE
    'custrecord_ns_ac_gen_aut', //NS GENERACION AUTOMATICA
    'custrecord_ns_ac_est',//ESTADO (ACTUALIZAR)
    'custrecord_ns_ac_asiento_rel', //NS ASIENTO RELACIONADO
    'custrecord_ns_ac_parent',//NS PARENT
    'custrecord_ns_ac_det', //DETALLE (ACTUALIZAR)
    'custrecord_ns_ac_motivo' //MOTIVO DEL ERROR (ACTUALIZAR)

  ],

    filters: [
      ['custrecord_ns_pe_parent', 'anyof', [astocancId]], // Filtra por el campo 'custrecord_ns_pe_parent' usando un valor específico
    ],
  });

  // Agregar columna de ordenamiento
  mySearch.sortColumns = [
    search.createColumn({ name: 'custrecord_ns_num' }) // Ordenar por el campo 'custrecord_ns_num'
  ];

  // Ejecuta la búsqueda y obtén los resultados
  var searchResults = mySearch.run().getRange({
    start: 0,
    end: 50, // Define la cantidad máxima de resultados que deseas obtener
  });
  

  //var salir=false;

   // CADA REGISTRO ES UN ITEM DE LA SECUENCIA DEL PROCESO DE CANCELACION
   searchResults.forEach(function (result) {
    {
      var idSecuencia=result.id;
      var internalId=result.getValue({name: 'custrecord_ns_ac_parent'});
      var numero=result.getValue({name: 'custrecord_ns_ac_nro'});
      var nsDetalle=result.getValue({name: 'custrecord_ns_ac_detalle'}); //id de secuencia a procesar
      var nsGeneracionAuto=result.getValue({name: 'custrecord_ns_ac_gen_aut'});
      var nsEstado=result.getValue({name: '	custrecord_ns_ac_est'});
      var nsAsientoRel=result.getValue({name: 'custrecord_ns_ac_asiento_rel'});
      var nsParent=result.getValue({name: 'custrecord_ns_ac_parent'});
      var nsDetalleValidacion=result.getValue({name: 'custrecord_ns_ac_det'});             
      var nsMotivo=result.getValue({name: 'custrecord_ns_ac_motivo'});      

      log.debug('Reset Status', idSecuencia + ' - ' + numero + ' - ' + nsDetalle );

      

      // Cargar el registro para actualizarlo
      var secuenciaRecord = record.load({
      type: 'customrecord_ns_ac_detalle',
      id: idSecuencia
      });

      actualizaEstadoDetalleProceso(estado_pendiente, secuenciaRecord, '', '');

      if(PROCESO_RESET_STATUS_DELETE_JOURNALS==1 && nsAsientoRel!=null && nsAsientoRel!='')
      {
        log.debug('Reset Status - Eliminar Journal Relacionado', nsAsientoRel);
        var estadoEliminacion=libjournal.eliminarJournal(nsAsientoRel);
        
      }

    }
  });
}
catch(e)
{
  log.debug('resetStatusProcess', e.message);
}

    
};

  function actualizaEstadoProceso(idRegistro, nuevoEstado, nuevoDetalle) {
    try {

      log.debug('Actualiza estado Proceso id:',idRegistro + ' - ' + nuevoEstado);
      // Cargar el registro de cancelación por el ID proporcionado
      var recordCancelacion = record.load({
        type: 'customrecord_ns_pe_asi_cancel',
        id: idRegistro
      });

      // Actualizar los campos "custrecord_ns_pe_estado" y "custrecord_ns_pe_detalle"
      recordCancelacion.setValue({
        fieldId: 'custrecord_ns_pe_estado',
        value: nuevoEstado
      });

      recordCancelacion.setValue({
        fieldId: 'custrecord_ns_pe_detalle',
        value: nuevoDetalle
      });

      // Guardar los cambios realizados en el registro
      recordCancelacion.save();

      log.debug('Actualiza estado Proceso','Registro de cancelación actualizado exitosamente.');
    } catch (e) {
      log.debug('Actualiza estado Proceso','Error al actualizar el registro de cancelación: ' + e.message);
    }
  }

  function actualizaEstadoDetalleProceso(estado, record, urlLog, astoRel, motivo)
  {
    log.debug('Actualiza estado Proceso Detalle', estado + ' - '  + astoRel);
    record.setValue({
      fieldId: 'custrecord_ns_ac_est', // ID del campo a actualizar
      value: estado // Nuevo valor del campo
      //value: null
    });

    if (urlLog!='undefined' &&  urlLog!=null)
    {
      record.setValue({
        fieldId: 'custrecord_ns_ac_det',
        value: urlLog
        //value: '<a href="' + urlPrefix + fileAux.url + '">' + 'Descargar' + '</a>'
      });
    }

    if (astoRel!='undefined' && astoRel!=null)
    {
      record.setValue({
        fieldId: 'custrecord_ns_ac_asiento_rel',
        value: astoRel
        //value: '<a href="' + urlPrefix + fileAux.url + '">' + 'Descargar' + '</a>'
      });
      
    }

    if (motivo!='undefined' && motivo!=null)
    {
      record.setValue({
        fieldId: 'custrecord_ns_ac_motivo',
        value: motivo
        //value: '<a href="' + urlPrefix + fileAux.url + '">' + 'Descargar' + '</a>'
      });
      
    }

    //return resultRow=row;
  try
  {

    var updatedRecordId = record.save({
      enableSourcing: true,
      ignoreMandatoryFields: false
    });
  }
  catch(error)
  {

    log.debug('Error al actualizar record', error.message);

  }

  return updatedRecordId;

  };
  
  //ACTUALIZA EL ESTADO DEL PROCESO AL FINALIZAR LA SECUENCIA
  function actualizarEstadoProcesoFinal(astocancId)
  {

    var estadoFinal=estado_procesando;

    //2. OBTENER REGISTROS DE NS AC DETALLE Y EVALUAR ESTADOS
    var searchName = 'customrecord_ns_ac_detalle';
  
    // Crea el objeto de búsqueda
    var mySearch = search.create({
      type: searchName,
      //columns: [], // Define las columnas que deseas recuperar en la consulta
      columns: [
      'custrecord_ns_ac_nro', //NUMERO
      'custrecord_ns_ac_detalle', //NS DETALLE
      'custrecord_ns_ac_gen_aut', //NS GENERACION AUTOMATICA
      'custrecord_ns_ac_est',//ESTADO (ACTUALIZAR)
      'custrecord_ns_ac_asiento_rel', //NS ASIENTO RELACIONADO
      'custrecord_ns_ac_parent',//NS PARENT
      'custrecord_ns_ac_det', //DETALLE (ACTUALIZAR)
      'custrecord_ns_ac_motivo' //MOTIVO
  
    ],
  
      filters: [
        ['custrecord_ns_ac_parent', 'anyof', [astocancId]], // Filtra por el campo 'custrecord_ns_pe_parent' usando un valor específico
      ],
    });
  
    // Agregar columna de ordenamiento
    mySearch.sortColumns = [
      search.createColumn({ name: 'custrecord_ns_ac_nro' }) // Ordenar por el campo 'custrecord_ns_num'
    ];
  
    // Ejecuta la búsqueda y obtén los resultados
    var searchResults = mySearch.run().getRange({
      start: 0,
      end: 50, // Define la cantidad máxima de resultados que deseas obtener
    });
    
  
    //var salir=false;
  
     // CADA REGISTRO ES UN ITEM DE LA SECUENCIA DEL PROCESO DE CANCELACION
     
      //EL ESTADO FINAL CONSIDERA LO SIGUIENTE
      //SI EXISTE UN ERROR Y SE HAN PROCESADO TODOS LOS ITEMS = ERROR
      //SI EXISTE UN ERROR Y EL PROCESO SE HA DETENIDO POR CONFIGURACIÓN (GENERAR AUTOMATICO = FALSE) Y EL ESTADO ES PENDIENTE = PROCESANDO
      //

      var pendienteCount=0;
      var finalizadoCount=0;
      var errorCount=0;
      var procesandoCount=0;


      for (var i = 0; i < searchResults.length; i++) {

        var result = searchResults[i];
      
        var idSecuencia=result.id;
        var internalId=result.getValue({name: 'custrecord_ns_ac_parent'});
        var numero=result.getValue({name: 'custrecord_ns_ac_nro'});
        var nsDetalle=result.getValue({name: 'custrecord_ns_ac_detalle'}); 
        var nsGeneracionAuto=result.getValue({name: 'custrecord_ns_ac_gen_aut'});
        var nsEstado=result.getValue({name: 'custrecord_ns_ac_est'});
        var nsAsientoRel=result.getValue({name: 'custrecord_ns_ac_asiento_rel'});
        var nsParent=result.getValue({name: 'custrecord_ns_ac_parent'});
        var nsDetalleValidacion=result.getValue({name: 'custrecord_ns_ac_det'});            
        var motivo= result.getValue({name: 'custrecord_ns_ac_motivo'});      

        estadoFinal=nsEstado;

        log.debug('ActualizarEstadoFinal', 'id Detalle: ' + idSecuencia + ' - ' + 'Estado: ' + nsEstado);

        switch(parseInt(nsEstado))
        {
          case (parseInt(estado_pendiente)):
            {
              pendienteCount+=1;
              break;
            }
            case (parseInt(estado_finalizado)):
              {
                finalizadoCount+=1;
                break;
              }
              case (parseInt(estado_error)):
                {
                errorCount+=1;
                break;
                }
                case(parseInt(estado_procesando)):
                {
                procesandoCount+=1;
                break;
                }

        }

        log.debug('Estado Count: ', pendienteCount + ' - ' + finalizadoCount + ' - ' + errorCount + ' - ' + procesandoCount);

        /*
        if (parseInt(nsEstado)===estado_error){
          log.debug('Estado Error Encontrado', nsEstado);
          break;
        }*/
    //});


      }

      if(errorCount>0)
        {
          estadoFinal=estado_error;
          log.debug('Error Count: ' + errorCount);
        }
        else
        {

            if (pendienteCount>0)
            {
              estadoFinal=estado_pendiente;
            }
            else
            {
              if (procesandoCount>0)
                estadofinal=estado_procesando;
            
            }
         }

          if (finalizadoCount==searchResults.length)
            estadofinal=estado_finalizado;

    log.debug('actualizarEstadoProcesoFinal', astocancId + ' - ' + estadoFinal );

    actualizaEstadoProceso(astocancId, estadoFinal);
  
      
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
        else
        {
          //04/11/2024 - SE AGREGO ESTA CONDICIÓN DEBIDO A UN ESCENARIO EN EL CUAL EL ITEM ANTERIOR DE LA SECUENCIA ENCONTRABA LA CUENTA DE CIERRE DE LA SECUENCIA ANTERIOR
          //Y NO ACUMULABA LOS SALDOS
          //Y EL CODIGO ASUMÍA QUE HABÍA UN ERROR
          saldoReturn=0;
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
        }*/
            /*recordlog.setValue('custrecord_ns_periodo_log', periodForLog);
            recordlog.setValue('custrecord_ns_status_log', "Procesando...");
            recordlog.setValue('custrecord_ns_report_log', "Procesando...");
            recordlog.setValue('custrecord_ns_book_log', "Asientos de cancelación " + periodname);
            id_log = recordlog.save();
            //log.debug('id_log', id_log);*/

        datosSearch = datosSearch.run().getRange(0, 10);

        var idReturn;

        if (datosSearch != null && datosSearch != '') {
            var columns = datosSearch[0].columns;
            idReturn = datosSearch[0].getValue(columns[0]);
        }

        return idReturn;
    }
      // Devolver la función principal para que se ejecute automáticamente
      return {
        execute: execute
      };
    
    });