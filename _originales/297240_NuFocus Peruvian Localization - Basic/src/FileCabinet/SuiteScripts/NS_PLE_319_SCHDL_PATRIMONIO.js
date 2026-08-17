/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 * @NModuleScope Public
 */

define([
  "N/search",
  "N/record",
  "N/runtime",
  "N/log",
  "N/file",
  "N/config",
  "N/format",
  "N/task",
  "./ns_library_ple_eeff"
], function (search, record, runtime, log, file, config, format, task, libraryple) {
  let currentScript = runtime.getCurrentScript();
  const MAX_FILE_SIZE = 9400000;
  const MAX_REMAINING_USAGE = 300;
  const MAX_PAGINATION_SIZE = 1000;
  const libroContable = "3";
  const saldoColDebe = 8;
  const saldoColHaber = 9;
  const movColDebe = 4;
  const movColHaber = 5;
  const departCol = 15;
  const claseCol = 14;

  //const SHOW_MULTIBOOKNAME = true;
  var ArrData = new Array();

  const execute = (context) => {
    try {
      let environmentFeatures = getEnviromentFeatures();
      let scriptParameters = getScriptParameters();
      log.error("scriptParameters", scriptParameters);
      log.error("environmentFeatures", environmentFeatures);

      

      var accounts = ["10"];

      var auxiliaryRecords = getAuxiliaryRecords(
        environmentFeatures,
        scriptParameters
      );

      log.error("getAuxiliaryRecords", auxiliaryRecords);
      log.debug("accountIds", accountIds);
      // log.debug("getAuxiliaryRecords", auxiliaryRecords);
      if (!scriptParameters.logRecordId)
        scriptParameters.logRecordId = createLogRecord(
          scriptParameters,
          environmentFeatures.hasSubsidiaries,
          auxiliaryRecords
        );

      log.debug("ID Catalogo", auxiliaryRecords.subsidiary.idCatalog);
      var cuentasRubro = generateSearch(
        scriptParameters,
        auxiliaryRecords,
        environmentFeatures
      );
      cuentasRubro = separarCuentas(cuentasRubro);

      var rubros = generateSearch34(
        scriptParameters,
        auxiliaryRecords
      );
      log.debug("RUBROS", rubros);
      //log.debug("CUENTAS RUBRO", cuentasRubro);

      //OBTENER EL RESULTADO DEL LIBRO DE ESTADO DE RESULTADOS
      var saldoRubros = libraryple.generarLibro(environmentFeatures, scriptParameters, auxiliaryRecords, '');
      log.error('saldoRubrosple', saldoRubros)

      var saldoResultado=0;

      if (saldoRubros)
      {
          if (saldoRubros.hasOwnProperty('2D07ST')) {
              saldoResultado = parseFloat(saldoRubros['2D07ST'].total);
          }
      }

      var accountIds = findAccountsByMultipleAccounts(
        accounts,
        scriptParameters.subsidiaryId,
        scriptParameters.context
      );
      log.error("getAuxiliaryRecords", auxiliaryRecords);
      log.debug("accountIds", accountIds);
      // log.debug("getAuxiliaryRecords", auxiliaryRecords);
      if (!scriptParameters.logRecordId)
        scriptParameters.logRecordId = createLogRecord(
          scriptParameters,
          environmentFeatures.hasSubsidiaries,
          auxiliaryRecords
        );
        /*getTransactionData(
        scriptParameters,
        environmentFeatures,
        auxiliaryRecords,
        accountIds
      );*/
      //PARA CUENTAS SIN CLASE NI DPTO
      obtieneResultadosIniciales(scriptParameters, auxiliaryRecords, 1);
      log.debug("obtieneResultadosIniciales 1", ArrData);
      obtieneResultadosMovimientos(scriptParameters, auxiliaryRecords, 1);
      log.debug("obtieneResultadosMovimientos 1", ArrData);
      obtieneResultadosGeneralBalance(scriptParameters, auxiliaryRecords, 1);
      log.debug("obtieneResultadosGeneralBalance 1", ArrData);
      var ArrData1 = ArrData;
      ArrData = [];
      //PARA CUENTAS CON CLASE O DPTO
      /*obtieneResultadosIniciales(scriptParameters, auxiliaryRecords, 2);
      log.debug("obtieneResultadosIniciales 2", ArrData);
      obtieneResultadosMovimientos(scriptParameters, auxiliaryRecords, 2);
      log.debug("obtieneResultadosMovimientos 2", ArrData);
      obtieneResultadosGeneralBalance(scriptParameters, auxiliaryRecords, 2);
      log.debug("obtieneResultadosGeneralBalance 2", ArrData);
      var ArrData2 = ArrData;
      log.debug("CUENTAS RUBRO", cuentasRubro);*/

      //obtieneSoloMovimientos(scriptParameters);
        log.debug("obtieneSoloMovimientos", ArrData);
        var ArrData2 = ArrData;
        /*for (let i = 0; i < ArrData.length; i++) {
          if (ArrData[i][0] == "6599101" || ArrData[i][0] == "6841501") {
            log.debug(ArrData[i][0] , ArrData[i]); // 28
          }
        }*/
                
        log.debug("CUENTAS RUBRO", cuentasRubro);

        //REQUIERE DE LA OBTENCIÓN DEL TOTAL FINAL DEL REPORTE DE ESTADO DE RESULTADOS

        //EL REPORTE OBTIENE SALDOS INICIALES Y SALDOS FINALES
        //COLOCAR LOS SALDOS AL 31 DE DICIEMBRE DEL AÑO ANTERIOR (SALDOS ANTERIOR) EN EL RUBRO "4D01ST"
        //COLOCAR LOS SALDOS DEL 31 DE DICIEMBRE DEL AÑO ANTERIOR (SALDO INICIAL) EN EL RUBRO "4D0201"
        //COLOCAR LOS SALDOS AL 31 DE DICIEMBRE DEL AÑO ACTUAL (SALDO FINAL)  EN EL RUBRO "4D02ST"

        //4D01ST = SALDO ANTERIOR
        //4D0201 = SALDO ANTERIOR
        //4D02ST= SALDO FINAL

        //SE OPERARÁ SOBRE 3 RUBROS
        //4D0226
        //4D02ST
        //4D0229

        //CUANDO SEA 4D0226 Y 4D02ST
        //OBTENER LOS SALDO POR CUENTAS A 2 DIGITOS PARA LAS CUENTAS E IR ARMANDO LA LINEA CON LA ESTRUCTURA PLE:
        //50: CAPITAL 
        //NN1: ACCIONES DE INVERSIÓN 
        //NN2: CAPITAL ADICIONAL
        //NN3: RESULTADOS NO REALIZADOS
        //58: RESERVAS LEGALES
        //NN4: OTRAS RESERVAS
        //59: RESULTADOS ACUMULADOS
        //NN5: DIFERENCIAS DE CONVERSION
        //NN5: AJUSTES AL PATRIMONIO
        //NN6: RESULTADO NETO DEL EJERCICIO
        //57: EXCEDENTE DE REVALUACION

        //OBTENER TOTAL FINAL DE ESTADO DE RESULTADOS
        var rubro4D0229=saldoResultado;//'-13867683.62';


        //ITERAR SOBRE ARRAYDATA1 Y OBTENER MONTOS SEGUN LAS CUENTAS 2 DOS DIGITOS (ORDENAR POR CUENTA)
        let separator = scriptParameters.format == "CSV" ? "," : "|";
        var monto50=obtenerMontoCuenta(ArrData1,'50', 1, 1, 3)*-1;
        var monto58=obtenerMontoCuenta(ArrData1,'58', 1, 1, 3)*-1;
        var monto59=obtenerMontoCuenta(ArrData1,'59', 1, 1, 3)*-1;
        var monto57=obtenerMontoCuenta(ArrData1,'57', 1, 1, 3)*-1;
        var stringData=''
        stringData+='20231231' + separator + '01'+ separator +'4D0201' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' +separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00'+ separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0226' + separator + parseFloat(monto50).toFixed(2) + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + parseFloat(monto58).toFixed(2) + separator + '0.00' + separator + parseFloat(monto59).toFixed(2) + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + parseFloat(monto57).toFixed(2) + separator + '0.00' + separator + '1' + separator +"\n";
        stringData+='20231231' + separator + '01' + separator + '4D0227' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0228' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0229' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0230' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0231' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00'+ separator + '0.00' + separator + parseFloat(saldoResultado).toFixed(2) + separator + '1' + separator +"\n";
        stringData+='20231231' + separator + '01' + separator + '4D0204' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0205' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0232' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0233' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0234' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0235' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0214' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0212' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D0236' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator +'0.00' + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + '1' + separator + "\n";
        stringData+='20231231' + separator + '01' + separator + '4D02ST' + separator + parseFloat(monto50).toFixed(2) + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + parseFloat(monto58).toFixed(2) + separator + '0.00' + separator + parseFloat(monto59).toFixed(2) + separator + '0.00' + separator + '0.00' + separator + '0.00' + separator + parseFloat(monto57).toFixed(2) + separator + parseFloat(saldoResultado).toFixed(2) + separator + '1' + separator +"\n";

        log.debug('rubro 4D0226', '20231231' + '|' + '01' + '|' + '4D0226' + '|' + parseFloat(monto50).toFixed(2) + '|' + '0.00' + '|' + '0.00' + '|'+ '0.00' + '|'+ parseFloat(monto58).toFixed(2) + '|'+ '0.00' + '|'+ parseFloat(monto59).toFixed(2) + '|'+ '0.00' + '|'+ '0.00' + '|'+ '0.00' + '|'+ parseFloat(monto57).toFixed(2) +  '|'+ '0.00' + '|');
        log.debug('rubro 4D0229', '20231231' + '|' + '01' + '|' + '4D0229' + '|' + '0.00'+ '|' + '0.00'+ '|' + '0.00'+ '|' + '0.00'+ '|' + '0.00'+ '|' + '0.00'+ '|' + '0.00'+ '|' + '0.00'+ '|' + '0.00' + '0.00'+ '|' + '0.00'+ '|' + parseFloat(rubro4D0229).toFixed(2) + '|');
        log.debug('rubro 4D02ST', '20231231' + '|' + '01' + '|' + '4D0226' + '|' + parseFloat(monto50).toFixed(2) + '|' + '0.00' + '|' + '0.00' + '|'+ '0.00' + '|'+ parseFloat(monto58).toFixed(2) + '|'+ '0.00' + '|'+ parseFloat(monto59).toFixed(2) + '|'+ '0.00' + '|'+ '0.00' + '|'+ '0.00' + '|'+ parseFloat(monto57).toFixed(2) + '|' + parseFloat(saldoResultado).toFixed(2) + '|1|');
        
        let headerString = getHeader(scriptParameters.format);
        let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
        //let separator = scriptParameters.format == "CSV" ? "," : "|";
        let auxiliaryFileContentSize = stringData.length;
        var idFile= saveFile(`${headerString}${stringData}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
  
/*
      var saldoRubros = vincularSaldos(
        rubros,
        cuentasRubro,
        ArrData1,
        ArrData2
      );

      const codigoCatalogo = auxiliaryRecords.subsidiary.idCatalog[0].value;
      const periodYear = auxiliaryRecords.period.periodYear;

      //GENERAR TXT DE RESULTADOS
      getStringFromJson(periodYear, codigoCatalogo, saldoRubros, scriptParameters, environmentFeatures, auxiliaryRecords);*/

      
    } catch (error) {
      log.error("error", error);
    }
  };

  const obtenerMontoCuenta = (ArrData, cuenta, operacion, naturaleza, DEBE_O_Haber) => {
    var totalCuenta=0;
    var arrCuentas = new Array();
    var tempSubTotal = 0;
    var Total = 0;
    const acumulador = {};
    const verificador = {};
    for (let j = 0; j < ArrData.length; j++) {
      //var tempCodigo = arrCuentas[j].codigo;
      if (ArrData[j][0]) {
        log.debug('empieza con', ArrData[j]);
        log.debug('empieza con', ArrData[j][0]);
        const empiezaEnCodeCuenta = ArrData[j][0].startsWith(cuenta); // 80 -> 8011101
        
        //const empiezaEnCodeCuenta = cuenta
        if (empiezaEnCodeCuenta) {
          log.debug('encontrada ' + empiezaEnCodeCuenta, Number(ArrData[j][saldoColDebe]) - Number(ArrData[j][saldoColHaber]));
          totalCuenta=Number(ArrData[j][saldoColDebe]) - Number(ArrData[j][saldoColHaber]);
          tempSubTotal += totalCuenta;
          log.debug('totalCuenta', totalCuenta);
          log.debug('tempSubtotal', tempSubTotal);
          /*
          //if (!terminaEnSToT) {
            //var DEBE_O_Haber = arrCuentas[i].debehaber; // Debe, Haber o los dos, campo obligatorio
            if (operacion == "1") { 
              // Operacion suma, campo obligatorio
              if (naturaleza == "2") {
                // Si es Saldo, campo obligatorio
                switch (DEBE_O_Haber) {
                  case "1": // Debe
                    totalCuenta += Number(
                      ArrData[j][saldoColDebe]
                    );
                    break;
                  case "2": // Haber
                    totalCuenta += Number(
                      ArrData[j][saldoColHaber]
                    );
                    break;
                  case "3": // Debe y Haber
                    totalCuenta +=
                      Number(ArrData[j][saldoColDebe]) -
                      Number(ArrData[j][saldoColHaber]);
                    break;
                }
              } else if (naturaleza == "1") {  //ESTAMOS ACÁ
                // Si es Movimiento, campo obligatorio

                switch (DEBE_O_Haber) {
                  case "1": // Debe
                    totalCuenta += Number(
                      ArrData[j][movColDebe]
                    );
                    break;
                  case "2": // Haber
                    totalCuenta += Number(
                      ArrData[j][movColHaber]
                    );
                    break;
                  case "3": // Debe y Haber
                    totalCuenta +=
                      Number(ArrData[j][movColDebe]) -
                      Number(ArrData[j][movColHaber]);
                    break;
                }
              }
            } else if (operacion) {
              // Operacion resta
              if (naturaleza == "2") {
                // Si es Saldo, campo obligatorio
                switch (DEBE_O_Haber) {
                  case "1": // Debe
                    totalCuenta -= Number(
                      ArrData[j][saldoColDebe]
                    );
                    break;
                  case "2": // Haber
                    totalCuenta -= Number(
                      ArrData[j][saldoColHaber]
                    );
                    break;
                  case "3": // Debe y Haber
                    totalCuenta -=
                      Number(ArrData[j][saldoColDebe]) -
                      Number(ArrData[j][saldoColHaber]);
                    break;
                }
              } else if (naturaleza == "1") {
                // Si es Movimiento, campo obligatorio
                switch (DEBE_O_Haber) {
                  case "1": // Debe
                    totalCuenta -= Number(
                      ArrData[j][movColDebe]
                    );
                    break;
                  case "2": // Haber
                    totalCuenta -= Number(
                      ArrData[j][movColHaber]
                    );
                    break;
                  case "3": // Debe y Haber
                    totalCuenta -=
                      Number(ArrData[j][movColDebe]) -
                      Number(ArrData[j][movColHaber]);
                    break;
                }
              }
            }*/
            
          /*}

          if (tempCodigo.endsWith("ST")) {
            acumulador[tempCodigo].total += tempSubTotal; // CUANDO LO SUMA, LO HACE EN EL CODGIO SUBTOTAL
            Total += tempSubTotal;
            tempSubTotal = 0;
          }

          if (terminaEnSToT && secondToLastNotS(tempCodigo)) {
            // mientras que sea un T
            acumulador[tempCodigo].total += Total;
            Total = 0;
          }*/
        }
        
      }
    }
    return tempSubTotal;
  }

    

  const getScriptParameters = (environmentFeatures) => {
    let scriptParameters = {};
    scriptParameters.subsidiaryId = currentScript.getParameter(
      "custscript_ns_ple_est_cam_pat_subsi_schd"
    );
    scriptParameters.periodId = currentScript.getParameter(
      "custscript_ns_ple_est_cam_pat_period_sch"
    );
    scriptParameters.format = currentScript.getParameter(
      "custscript_ns_ple_est_cam_pat_format_sch"
    );
    scriptParameters.accbook = currentScript.getParameter(
      "custscript_ns_ple_est_cam_pat_acc_book_s"
    );
    scriptParameters.auxiliaryFileNumber = Number(
      currentScript.getParameter("custscript_ns_ple__est_cam_pat_auxfilen")
    );
    scriptParameters.auxiliaryInternalId = currentScript.getParameter(
      "custscript_ns_ple_est_cam_pat_auxintid_s"
    );
    scriptParameters.logRecordId = currentScript.getParameter(
      "custscript_ns_ple_est_cam_pat_logid_schd"
    );
    scriptParameters.folderId = currentScript.getParameter(
      "custscript_ns_filecabinet_id"
    );
    scriptParameters.context = currentScript.getParameter(
      "custscript_ns_ple_est_cam_pat_contexto"
    );
    log.error("scriptParameters", scriptParameters);
    return scriptParameters;
  };

  const getEnviromentFeatures = () => {
    let features = {};
    features.hasSubsidiaries = runtime.isFeatureInEffect({
      feature: "SUBSIDIARIES",
    });
    features.hasSuiteTax = runtime.isFeatureInEffect({
      feature: "TAX_OVERHAULING",
    });

    /*features.isMultibookingEnabled = runtime.isFeatureInEffect({
                feature: "MULTIBOOK"
            });*/
    return features;
  };

  const getAuxiliaryRecords = (environmentFeatures, scriptParameters) => {
    let auxiliaryFields = {};

    auxiliaryFields.subsidiary = getSubsidiaryRecord(
      environmentFeatures.hasSubsidiaries,
      environmentFeatures.hasSuiteTax,
      scriptParameters.subsidiaryId
    );

    auxiliaryFields.period = getPeriodRecord(scriptParameters.periodId);

    //auxiliaryFields.multibookname = getMultibookName(scriptParameters.accbook);
    // log.debug('Periodo',auxiliaryFields.period);
    return auxiliaryFields;
  };

  const getMultibookName = (InternalId) => {
    var accountingBookSearch = search.create({
      type: "accountingbook",
      columns: ["internalid", "name"],
      filters: [
        search.createFilter({
          name: "internalid",
          operator: search.Operator.IS,
          values: InternalId,
        }),
      ],
    });
    // var accountIds = []
    var bookName = "";
    accountingBookSearch.run().each(function (result) {
      bookName = result.getValue("name");
      // log.debug('bookName1', bookName)
      return true;
    });

    // log.debug('bookName2', bookName)
    // log.debug('searchResults', searchResults)
    return bookName;
  };

  const getSubsidiaryRecord = (
    hasSubsidiariesFeature,
    hasSuiteTax,
    subsidiaryId
  ) => {
    let subsidiaryRecord = {
      taxidnum: "",
      name: "",
      legalname: "",
      idCatalog: "",
    };
    try {
      if (hasSubsidiariesFeature) {
        if (!subsidiaryId) return subsidiaryRecord;
        let taxColumn = hasSuiteTax ? "taxregistrationnumber" : "taxidnum";
        let subsidiarySearch = search.lookupFields({
          type: search.Type.SUBSIDIARY,
          id: subsidiaryId,
          columns: [
            taxColumn,
            "name",
            "legalname",
            "custrecord_ns_ple_anx22_catalogo_ef",
          ],
        });
        subsidiaryRecord.taxidnum = subsidiarySearch[taxColumn];
        subsidiaryRecord.name = subsidiarySearch.name;
        subsidiaryRecord.legalname = subsidiarySearch.legalname;
        subsidiaryRecord.idCatalog =
          subsidiarySearch.custrecord_ns_ple_anx22_catalogo_ef;
      } else {
        let company = config.load({
          type: config.Type.COMPANY_INFORMATION,
        });
        subsidiaryRecord.taxidnum = company.getValue("employerid");
        subsidiaryRecord.name = "";
        subsidiaryRecord.legalname = "";
        subsidiaryRecord.idCatalog = "";
      }
    } catch (error) {
      log.error("An error was found in [getSubsidiaryRecord]", error);
    }
    return subsidiaryRecord;
  };

  const getPeriodRecord = (periodId) => {
    let periodRecord = {
      endDate: "",
      periodYear: "",
      periodIdForLog: "",
      startDate: "",
    };
    try {
      var periodSearch = search.lookupFields({
        type: search.Type.ACCOUNTING_PERIOD,
        id: periodId,
        columns: ["startdate"],
      });
      let startDate = format.parse({
        value: periodSearch.startdate,
        type: format.Type.DATE,
      });
      periodRecord.startDate = periodSearch.startdate;
      var periodYear = startDate.getFullYear();
      var periodEndDate = new Date(periodYear, 11, 31);
      periodRecord.periodYear = periodYear;
      periodRecord.endDate = format.format({
        value: periodEndDate,
        type: format.Type.DATE,
      });
      periodRecord.periodIdForLog = getPeriodForLog(periodRecord.endDate);
    } catch (error) {
      log.error("An error was found in [getPeriodRecord]", error);
    }
    // log.debug("periodSearch.startdate",periodSearch.startdate);
    // log.debug("Periodo Completo",periodRecord);
    return periodRecord;
  };

  const getTransactionData = (
    scriptParameters,
    environmentFeatures,
    auxiliaryRecords,
    accountIds
  ) => {
    let savedSearch = search.load({
      id: "customsearch_ns_pe_inv_bal_esta_sit_fi",
    }); // PREGUNTAR:   Id es correcto? Es el mismo del Suitelet?
    // log.debug('environmentFeatures',environmentFeatures);
    if (environmentFeatures.hasSubsidiaries) {
      let subsidiaryFilter = search.createFilter({
        name: "subsidiary",
        operator: search.Operator.ANYOF,
        values: scriptParameters.subsidiaryId,
      });
      savedSearch.filters.push(subsidiaryFilter);
    }

    let endDateFilter = search.createFilter({
      name: "startdate",
      join: "accountingperiod",
      operator: search.Operator.ONORBEFORE,
      values: auxiliaryRecords.period.endDate,
    });
    savedSearch.filters.push(endDateFilter);
    /*
            if (scriptParameters.auxiliaryInternalId) {
                let itemIdFilter = search.createFilter({
                    name: "formulatext",
                    formula: "{item.internalid}",
                    operator: search.Operator.GREATERTHAN,
                    values: scriptParameters.auxiliaryInternalId
                });
                savedSearch.filters.push(itemIdFilter);
            }
*/

    /*if (environmentFeatures.isMultibookingEnabled){
                var multibookFilter = search.createFilter({
                    name: 'accountingbook',
                    join: 'accountingtransaction',
                    operator: search.Operator.IS,
                    values: [scriptParameters.accbook]
                });
                savedSearch.filters.push(multibookFilter);
            }

            if (environmentFeatures.isMultibookingEnabled){
                var formulaText = "CASE WHEN {accountingtransaction.account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
                //CREAR COLUMNAS PARA OBTENER MONTOS
                //valor contable del intangible (07)
                var reemplaza03Column = search.createColumn({
                    name: 'formulacurrency',
                    summary: 'SUM',
                    formula: "NVL({accountingtransaction.debitamount},0)-NVL({accountingtransaction.creditamount},0)"
                });
                //savedSearch.columns.push(reemplaza09Column);
                savedSearch.columns[3]=reemplaza03Column;
                log.debug('reemplaza columna 3', true);
                //NVL({accountingtransaction.debitamount},0)-NVL({accountingtransaction.creditamount},0)
                //Amortizacion del Intangible
                var reemplaza03Column = search.createColumn({
                    name: 'formulacurrency',
                    summary: 'SUM',
                    formula: "NVL({accountingtransaction.debitamount},0)-NVL({accountingtransaction.creditamount},0)"
                });
                //savedSearch.columns.push(reemplaza09Column);
                savedSearch.columns[3]=reemplaza03Column;
                log.debug('reemplaza columna 3', true);
            }
            else{
                var formulaText = "CASE WHEN {account.id} IN (" + accountIds.map(String).join(',') + ") THEN 1 ELSE 0 END";
            }

            // Crea una expresión de filtro basada en la fórmula
            var formulaFilter = search.createFilter({
                name: 'formulatext',
                operator: search.Operator.IS,
                values: [1], 
                formula: formulaText
            });

            log.debug('formulaText', formulaText);

            // Agrega la expresión de filtro al search
            savedSearch.filters.push(formulaFilter);
            */
    // if (environmentFeatures.hasSuiteTax) {
    //     let suiteTaxDocumentNumberColumn = search.createColumn({
    //         name: "formulatext",
    //         summary: "GROUP",
    //         formula: "NVL({vendor.defaulttaxreg},'')"
    //     });
    //     savedSearch.columns[4] = suiteTaxDocumentNumberColumn;
    // }
    let pagedData = savedSearch.runPaged({ pageSize: MAX_PAGINATION_SIZE });

    let headerString = getHeader(scriptParameters.format);

    let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
    let separator = scriptParameters.format == "TXT" ? "|" : ",";
    log.debug("separator", separator);
    let transactionDataString = "";
    let auxiliaryFileContentSize = 0;

    let lastInternalId = "";
    let json = {};
    //log.debug('Valor de PagedData',pagedData);
    for (let i = 0; i < pagedData.pageRanges.length; i++) {
      if (currentScript.getRemainingUsage() <= MAX_REMAINING_USAGE) {
        let page = pagedData.fetch({
          index: pagedData.pageRanges[i].index,
        });

        for (let j = 0; j < page.data.length; j++) {
          let result = page.data[j];
          // log.debug("Valor result if",result);
          let currentInternalId = result.getValue(result.columns[1]);
          if (lastInternalId == currentInternalId) {
            // log.debug("if",'if');
            // log.debug("json",json[currentInternalId]);
            let rowInString = getRowInString(
              result,
              separator,
              json[currentInternalId]
            );
            transactionDataString += rowInString;
          } else {
            // log.debug("else",'else');
            saveFile(
              `${headerString}${transactionDataString}`,
              auxiliaryFileNumber,
              scriptParameters,
              environmentFeatures,
              auxiliaryRecords,
              auxiliaryFileContentSize
            );
            auxiliaryFileNumber++;
            auxiliaryFileContentSize = 0;
            transactionDataString = "";
            scriptParameters.auxiliaryFileNumber = auxiliaryFileNumber;
            scriptParameters.lastInternalId = lastInternalId;
            executeScriptRecall(scriptParameters);
            return;
          }
        }
      } else {
        let page = pagedData.fetch({
          index: pagedData.pageRanges[i].index,
        });

        for (let j = 0; j < page.data.length; j++) {
          let result = page.data[j];
          if (result.getValue(result.columns[1]) != 0) {
            // log.debug("Valor result else",result);
            let currentInternalId = result.getValue(result.columns[2]);
            if (json[currentInternalId] === undefined) {
              json[currentInternalId] = {};
              json[currentInternalId].periodo = result.getValue(
                result.columns[0]
              );
              json[currentInternalId].codigoCatalogo = result.getValue(
                result.columns[1]
              );
              json[currentInternalId].codigoRubroFin = result.getValue(
                result.columns[2]
              );
              json[currentInternalId].saldoRubroCont = result.getValue(
                result.columns[3]
              ); // == '- None -' ? '' : result.getValue(result.columns[3]);
              json[currentInternalId].estado = result.getValue(
                result.columns[4]
              );
            }
            //log.debug("json",json);

            let rowInString = getRowInString(
              result,
              separator,
              json[currentInternalId]
            );
            transactionDataString += rowInString;
            let stringSize = lengthInUtf8Bytes(rowInString);
            auxiliaryFileContentSize += stringSize;

            if (auxiliaryFileContentSize > MAX_FILE_SIZE) {
              //log.error("getTransactionData MAX_FILE_SIZE", auxiliaryFileContentSize);
              saveFile(
                `${headerString}${transactionDataString}`,
                auxiliaryFileNumber,
                scriptParameters,
                environmentFeatures,
                auxiliaryRecords,
                auxiliaryFileContentSize
              );
              auxiliaryFileNumber++;
              auxiliaryFileContentSize = 0;
              transactionDataString = "";
              scriptParameters.auxiliaryFileNumber = auxiliaryFileNumber;
            }

            lastInternalId = currentInternalId;
          }
        }
      }
    }
    saveFile(
      `${headerString}${transactionDataString}`,
      auxiliaryFileNumber,
      scriptParameters,
      environmentFeatures,
      auxiliaryRecords,
      auxiliaryFileContentSize
    );
  };

  const getStringFromJson = (periodYear, codigoCatalogo, json, scriptParameters, environmentFeatures, auxiliaryRecords) => {
    let transactionDataString = "";
    let separator = scriptParameters.format == "CSV" ? "," : "|";
    Object.entries(json).forEach(([key, value]) => {
      if (Math.abs(parseFloat(value.total))>0)
      {
        let rowInString= periodYear + separator + codigoCatalogo + separator + key + separator  + parseFloat(value.total).toFixed(2) + separator + "1" + separator + "\n";
        transactionDataString += rowInString;
      }
    });
      log.error('fin de iteracion json', transactionDataString.length);
      log.error('fin de iteracion json', transactionDataString);
      /* var finalData='';
      finalData= finalData + transactionDataString; */
      let headerString = getHeader(scriptParameters.format);
      let auxiliaryFileNumber = scriptParameters.auxiliaryFileNumber;
      //let separator = scriptParameters.format == "CSV" ? "," : "|";
      let auxiliaryFileContentSize = 0;
      var idFile= saveFile(`${headerString}${transactionDataString}`, auxiliaryFileNumber, scriptParameters, environmentFeatures, auxiliaryRecords, auxiliaryFileContentSize);
      //updateLogRecord();
    }

  const getRowInString = (searchResult, separator, json) => {
    let columns = searchResult.columns;
    // log.debug("json",json);
    //log.debug('Columnas',columns);
    let rowString = "";
    let { periodo, codigoCatalogo, codigoRubroFin, saldoRubroCont, estado } =
      json;
    let value = "";
    for (let i = 0; i < 5; i++) {
      value =
        searchResult.getText(columns[i]) || searchResult.getValue(columns[i]);
      if (i == 0) value = periodo;
      if (i == 1) value = codigoCatalogo;
      if (i == 2) value = codigoRubroFin;
      if (i == 3) value = saldoRubroCont;
      if ([3].indexOf(i) >= 0) value = value == ".00" ? "0.00" : value;
      if (i == 4) value = estado;
      rowString += `${value}${separator}`;
    }
    return `${rowString}\n`;
  };

  const lengthInUtf8Bytes = (string) => {
    let utf8String = encodeURIComponent(string).match(/%[89ABab]/g);
    return string.length + (utf8String ? utf8String.length : 0);
  };

  const executeScriptRecall = (scriptParameters) => {
    let params = {};

    params["custscript_ns_ple_bal_est_fin_subsi_schd"] =
      scriptParameters.subsidiaryId;
    params["custscript_ns_ple_bal_est_fin_period_sch"] =
      scriptParameters.periodId;
    params["custscript_ns_ple_bal_est_fin_format_sch"] =
      scriptParameters.format;
    params["custscript_ns_ple_bal_est_fin_contexto"] = scriptParameters.context;

    //log.error("executeScriptRecall Params", params);
    let scheduledTask = task.create({
      taskType: task.TaskType.SCHEDULED_SCRIPT,
      scriptId: "customscript_ns_ple_319_schdl",
      deploymentId: "customdeploy_ns_ple_319_schdl",
      params: params,
    });
    scheduledTask.submit();
  };

  const getHeader = (documentFormat) => {
    if (documentFormat != "CSV") return "";
    return "Periodo, Codigo de Catalogo, Codigo Rubro Estado Financiero, Capital,Acciones de Inversion, Capital Adicional,Resultados no Realizados, Reservas Legales, Otras Reservas, Resultados Acumulados, Diferencias de Conversion, Ajustes al Patrimonio, Resultado Neto del Ejercicio, Excedente de Revaluacion, Resultado del Ejercicio, Estado de Operacion\n";
  };

  const saveFile = (
    fileContent,
    auxiliaryFileNumber,
    scriptParameters,
    environmentFeatures,
    auxiliaryRecords,
    auxiliaryFileContentSize
  ) => {
    let fileName = getFileName(
      auxiliaryRecords,
      auxiliaryFileNumber,
      auxiliaryFileContentSize
    );
    fileName =
      scriptParameters.format == "CSV" ? `${fileName}.csv` : `${fileName}.txt`;
    let fileType =
      scriptParameters.format == "CSV" ? file.Type.CSV : file.Type.PLAINTEXT;
    let createdFile = createFile(
      fileName,
      fileType,
      fileContent,
      file.Encoding.UTF8,
      scriptParameters.folderId
    );
    let fileId = createdFile.save();
    let loadedFile = file.load({ id: fileId });
    let logRecordId =
      auxiliaryFileNumber == 0
        ? scriptParameters.logRecordId
        : createLogRecord(
            scriptParameters,
            environmentFeatures.hasSubsidiaries,
            auxiliaryRecords
          );
    //log.error("saveFile", fileName);
    updateLogRecord(
      logRecordId,
      loadedFile,
      fileName,
      scriptParameters,
      environmentFeatures,
      auxiliaryRecords
    );
  };

  const getFileName = (
    auxiliaryRecords,
    fileNumber,
    auxiliaryFileContentSize
  ) => {
    let withData = auxiliaryFileContentSize == 0 ? "0" : "1";
    return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}1231031900011${withData}11_${fileNumber}`;
    //return `LE${auxiliaryRecords.subsidiary.taxidnum}${auxiliaryRecords.period.periodYear}1231030100011${withData}11_${fileNumber}`;
    //LERRRRRRRRRRRAAAAMMDD030100CCOIM1.TXT
  };

  const createFile = (name, fileType, contents, encoding, folder) => {
    log.error("name", name);
    log.error("fileType", fileType);
    log.error("contents", contents);
    log.error("encoding", encoding);
    log.error("folder", folder);
    return file.create({
      name,
      fileType,
      contents,
      encoding,
      folder,
    });
  };

  const updateLogRecord = (
    logRecordId,
    loadedFile,
    fileName,
    scriptParameters,
    environmentFeatures,
    auxiliaryRecords
  ) => {
    let values = {};
    if (environmentFeatures.hasSubsidiaries) {
      values.custrecord_ns_subsidiary_log = scriptParameters.subsidiaryId;
    }
    values.custrecord_ns_report_log = fileName;
    values.custrecord_ns_status_log = "Generated";
    values.custrecord_ns_book_log =
      "Libro de Inv. y Bal - Estado de Cambios en el patrimonio neto";
    /*if (SHOW_MULTIBOOKNAME) {
                log.debug('auxiliaryRecords', auxiliaryRecords)
                values.custrecord_ns_book_log += ' - ' + auxiliaryRecords.multibookname
            }*/
    values.custrecord_ns_file_cabinet_log = `${loadedFile.url}&_xd=T`;
    return record.submitFields({
      type: "customrecord_ns_custrec_gen_logs",
      id: logRecordId,
      values,
    });
  };
  //OBTENER INFORMACION DEL RECORD DE ACCIONISTAS
  const generateSearch = (
    scriptParameters,
    auxiliaryRecords,
    environmentFeatures
  ) => {
    var savedSearchRubro = search.create({
      type: "customrecord_ns_ple_est_finan_rubro_cuen",
      columns: [
        search.createColumn({
          name: "custrecord_ns_ple_eeff_cta",
          label: "Cuenta"
        }),
        search.createColumn({
          name: "custrecord_ns_ple_eeff_operacion",
          label: "Operacion",
        }),
        search.createColumn({
          name: "custrecord_ns_ple_anex34_est_fin_codigo", // Aqui tenemos el codigo del rubro
          join: "custrecord_nd_ple_eeff_rubro",
        }),
        search.createColumn({
          name: "custrecord_ns_ple_anex34_est_fin_orden",
          join: "custrecord_nd_ple_eeff_rubro",
          sort: search.Sort.ASC,
        }), //Ayuda a comparar los codigos
        search.createColumn({
          name: "custrecord_ns_ple_eeff_naturaleza",
          label: "Naturaleza",
        }),
        search.createColumn({
          name: "custrecord_ns_ple_eeff_debehaber",
          label: "Debehaber",
        }),
        search.createColumn({
          name: "custrecord_ns_ple_eeff_dpto",
          label: "Departamento",
        }),
        search.createColumn({
          name: "custrecord_ns_ple_eeff_clase",
          label: "Clase",
        }),
      ],
    });

    //log.error('savedSearch1',savedSearch1);
    log.error('savedSearchRubro11',savedSearchRubro);

    log.error("subsidiaryIdg", scriptParameters.subsidiaryId);

    //AGREGAR FILTRO DE SUBSIDIARIA
    if (environmentFeatures.hasSubsidiaries) {
      let subsidiaryFilter = search.createFilter({
        name: "custrecord_ns_ple_eeff_subidiaria",
        operator: search.Operator.ANYOF,
        values: scriptParameters.subsidiaryId,
      });
      savedSearchRubro.filters.push(subsidiaryFilter);
    }
    if (environmentFeatures.hasSubsidiaries) {
      let catalogFilter = search.createFilter({
        name: "custrecord_ns_ple_eeff_catalog",
        operator: search.Operator.ANYOF,
        values: auxiliaryRecords.subsidiary.idCatalog[0].value,
      });
      savedSearchRubro.filters.push(catalogFilter);
    }
    if (environmentFeatures.hasSubsidiaries) {
      let bookFilter = search.createFilter({
        name: "custrecord_nd_ple_reporte",
        operator: search.Operator.ANYOF,
        values: libroContable,
      });
      savedSearchRubro.filters.push(bookFilter);
    }

    //FIN DE CREACION DE SEARCH PARA CARGA DE INFORMACIÓN DE ACCIONISTAS
    //OBTENER Y ACUMULAR MONTOS DE ACCIONES (NUMERO DE ACCIONES / PORCENTAJE)
    let json1 = {};
    var auxArray = new Array();

    // Fetch the data from the saved search
    let pagedData1 = savedSearchRubro.runPaged({
      pageSize: MAX_PAGINATION_SIZE,
    });
    log.error("savedSearchRubro - pagedData1", pagedData1);
    // Process the data
    for (let i = 0; i < pagedData1.pageRanges.length; i++) {
      let page = pagedData1.fetch({
        index: pagedData1.pageRanges[i].index,
      });
      for (let j = 0; j < page.data.length; j++) {
        let result = page.data[j];
        //log.debug('armar json',result);
        json1[j] = {};
        json1[j].cuenta = result.getValue(result.columns[0]);
        json1[j].operacion = result.getValue(result.columns[1]);
        json1[j].codigo = result.getValue(result.columns[2]);
        json1[j].naturaleza = result.getValue(result.columns[4]);
        json1[j].debehaber = result.getValue(result.columns[5]);
        json1[j].departamento = result.getValue(result.columns[6]);
        json1[j].clase = result.getValue(result.columns[7]);
        auxArray.push(json1[j]);
      }
    }
    log.debug("AQUII", auxArray);
    return auxArray;
  };

  const generateSearch34 = (
    scriptParameters,
    auxiliaryRecords
  ) => {
    var savedSearchRubro = search.create({
      type: "customrecord_ns_ple_anex34_cod_est_finan",
      columns: [
        search.createColumn({
          name: "custrecord_ns_ple_anex34_est_fin_codigo",
          label: "Codigo",
        }),
        search.createColumn({
          name: "custrecord_ns_ple_anex34_est_fin_orden",
          label: "Orden",
          sort: search.Sort.ASC,
        }),
        search.createColumn({
          name: "custrecord_ns_ple_anex34_est_fin_tipo",
          label: "Tipo",
        }),
      ],
    });

    //log.error('savedSearch1',savedSearch1);

    log.error("subsidiaryIdg", scriptParameters.subsidiaryId);

    //AGREGAR FILTRO DE SUBSIDIARIA
    /*if(environmentFeatures.hasSubsidiaries){
                let subsidiaryFilter = search.createFilter({
                    name: "custrecord_ns_ple_eeff_subidiaria",
                    operator: search.Operator.ANYOF,
                    values: scriptParameters.subsidiaryId
                });
                savedSearchRubro.filters.push(subsidiaryFilter);
             }
             */
    let catalogFilter = search.createFilter({
      name: "custrecord_ns_ple_anex34_est_fin_anex_22",
      operator: search.Operator.ANYOF,
      values: auxiliaryRecords.subsidiary.idCatalog[0].value,
    });
    savedSearchRubro.filters.push(catalogFilter);

    let bookFilter = search.createFilter({
      name: "custrecord_ns_ple_anex34_est_fin_libro",
      operator: search.Operator.ANYOF,
      values: libroContable,
    });
    savedSearchRubro.filters.push(bookFilter);
    log.debug("BOOK", bookFilter);

    //FIN DE CREACION DE SEARCH PARA CARGA DE INFORMACIÓN DE ACCIONISTAS
    //OBTENER Y ACUMULAR MONTOS DE ACCIONES (NUMERO DE ACCIONES / PORCENTAJE)
    let json1 = {};
    var auxArray = new Array();

    // Fetch the data from the saved search
    let pagedData1 = savedSearchRubro.runPaged({
      pageSize: MAX_PAGINATION_SIZE,
    });
    log.error("savedSearchRubro - pagedData1", pagedData1);
    // Process the data
    for (let i = 0; i < pagedData1.pageRanges.length; i++) {
      let page = pagedData1.fetch({
        index: pagedData1.pageRanges[i].index,
      });
      for (let j = 0; j < page.data.length; j++) {
        let result = page.data[j];
        json1[j] = {};
        json1[j].codigo = result.getValue(result.columns[0]);
        json1[j].orden = result.getValue(result.columns[1]);
        json1[j].tipo = result.getValue(result.columns[2]);
        auxArray.push(json1[j]);
      }
    }
    log.debug("AQUII", auxArray);
    return auxArray;
  };

  const createLogRecord = (
    scriptParameters,
    hasSubsidiariesFeature,
    auxiliaryRecords
  ) => {
    let logRecord = record.create({
      type: "customrecord_ns_custrec_gen_logs",
    });

    if (hasSubsidiariesFeature) {
      logRecord.setValue(
        "custrecord_ns_subsidiary_log",
        scriptParameters.subsidiaryId
      );
    }

    logRecord.setValue("custrecord_ns_report_log", "Procesando...");
    logRecord.setValue("custrecord_ns_status_log", "Procesando...");
    logRecord.setValue("custrecord_ns_file_cabinet_log", "");
    //logRecord.setValue("custrecord_ns_book_log", "Libro de Inv. y Bal - Estado de Situación Financiera");
    var reportName = "Libro de Inv. y Bal - Estado de Cambios en el patrimonio neto";

    logRecord.setValue("custrecord_ns_book_log", reportName);
    logRecord.setValue(
      "custrecord_ns_periodo_log",
      auxiliaryRecords.period.periodIdForLog
    );
    return logRecord.save();
  };

  function getPeriodForLog(periodEndDate) {
    //log.error("periodEndDate", periodEndDate);
    var resultSearch = search
      .create({
        type: "accountingperiod",
        filters: [["enddate", "on", periodEndDate]],
        columns: [
          search.createColumn({
            name: "internalid",
            sort: search.Sort.DESC,
            label: "Internal ID",
          }),
        ],
      })
      .run()
      .getRange(0, 10);
    var periodId = resultSearch[0].getValue(resultSearch[0].columns[0]);
    //log.error("periodId", periodId);
    return periodId;
  }

  function findAccountsByMultipleAccounts(Accounts, subsidiary, context) {
    var accountIds = [];

    var accountSearch;
    var accountsStr = "";
    for (var i = 0; i < Accounts.length; i++) {
      if (i < Accounts.length - 1) {
        accountsStr = accountsStr + "'" + Accounts[i] + "', ";
      } else {
        accountsStr = accountsStr + "'" + Accounts[i] + "'";
      }
    }
    // Crea un objeto de búsqueda para encontrar cuentas con un número de cuenta que coincida con los dos primeros dígitos.
    var formulaTextAccounts =
      "CASE WHEN SUBSTRING({number},1,2) IN (" +
      accountsStr +
      ") THEN 1 ELSE 0 END";

    for (var i = 0; i < Accounts.length; i++) {
      //FILTROS (ORDEN)
      //1. SUBSIDIARIA (SI EXISTE)
      //2. custrecord_ns_localbook
      //3.1 SI TIENE CONTEXTO, CONTEXTO Y NUMERO LOCALIZADO
      //3.2 NO TIENE CONTEXTO, EL NUMERO DE LA CUENTA

      if (subsidiary != null) {
        var accountSearch = search.create({
          type: search.Type.ACCOUNT,
          filters: [
            search.createFilter({
              name: "subsidiary",
              operator: search.Operator.ANYOF,
              values: subsidiary,
            }),
            search.createFilter({
              name: "custrecord_ns_localbook",
              operator: search.Operator.IS,
              values: true,
            }),
          ],
          columns: ["internalid"],
        });
      } else {
        var accountSearch = search.create({
          type: search.Type.ACCOUNT,
          filters: [
            search.createFilter({
              name: "custrecord_ns_localbook",
              operator: search.Operator.IS,
              values: true,
            }),
          ],
          columns: ["internalid"],
        });
      }

      //EVALUAR SI INSTANCIA MANEJA CONTEXTO
      if (context != null) {
        //AGREGAR EL FILTRO DE CONTEXTO

        var contextFilter = search.createFilter({
          name: "accountingcontext",
          //join: 'accountingtransaction',
          operator: search.Operator.IS,
          values: [context],
        });
        accountSearch.filters.push(contextFilter);

        //AGREGA FILTRO DE NUMERO DE CUENTA LOCALIZADO
        var contextFilter2 = search.createFilter({
          name: "localizednumber",
          operator: search.Operator.STARTSWITH,
          values: Accounts[i],
        });
        accountSearch.filters.push(contextFilter2);
      } else {
        var contextFilter2 = search.createFilter({
          name: "number",
          operator: search.Operator.STARTSWITH,
          values: Accounts[i],
        });
        accountSearch.filters.push(contextFilter2);
      }

      accountSearch.run().each(function (result) {
        var accountId = result.getValue("internalid");
        accountIds.push(accountId);
        return true; // Continúa procesando los resultados.
      });
    }

    return accountIds;
  }

  function obtieneResultadosIniciales(
    scriptParameters,
    auxiliaryRecords,
    tipo
  ) {
    //log.error();
    var searchId = "";
    switch (tipo) {
      case 1: { //SALDOS INICIALES
        searchId = "customsearch_ns_pe_eeff_trial_balance_si"; //customsearch_ns_pe_trial_balance_si
        break;
      }
      case 2: { //SALDOS INCIALES CON CLASE Y DPTO
        searchId = "customsearch_ns_pe_eeff_tri_bal_si_cd"; //customsearch_ns_pe_trial_balance_si_clsd
        break;
      }
    }

    var searchLoad = search.load({
      id: searchId,
    });
    var filters = searchLoad.filters;
    var filterOne = search.createFilter({
      name: "enddate",
      join: "accountingperiod",
      operator: search.Operator.BEFORE,
      values: auxiliaryRecords.period.startDate,
    });
    var filterTwo = search.createFilter({
      name: "subsidiary",
      operator: search.Operator.ANYOF,
      values: scriptParameters.subsidiaryId,
    });
    filters.push(filterOne);
    filters.push(filterTwo);
    var initMinDoc = 0;
    var initMaxDoc = 1000;
    var resultSet = searchLoad.run();
    var busqStop = false;
    var superaMemoria = false;
    var filAuxiliar = 0;
    while (!busqStop) {
      var result = resultSet.getRange({
        start: initMinDoc,
        end: initMaxDoc,
      });

      if (result != null && result != "") {
        log.error("rango", initMinDoc + "-" + initMaxDoc);
        var intLength = result.length;
        log.error("tamano", intLength);
        //log.error("Remaining governance units Ini: " + scriptObj.getRemainingUsage());
        for (var i = 0; i < intLength; i++) {
          // Cantidad de lienas
          filAuxiliar++;

          // Obtiene los valores de la columna
          // columnsDatosInic = objDatosInicialesSearchResult[filDatosInic].getAllColumns();

          // Descripcion del Articulo

          var ArrTemp = new Array();
          ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
          ArrTemp[1] = result[i].getValue(searchLoad.columns[1]);
          ArrTemp[2] = 0;
          ArrTemp[3] = 0;

          /*if (result[i].getValue(searchLoad.columns[2]) == '.00') { 
                            ArrTemp[2] = 0; 
                        } else {
                            ArrTemp[2] = result[i].getValue(searchLoad.columns[2]);
                        }*/

          /*if (result[i].getValue(searchLoad.columns[3]) == '.00') { 
                            ArrTemp[3] = 0; 
                        } else {
                            ArrTemp[3] = result[i].getValue(searchLoad.columns[3]);
                        }*/

          ArrTemp[4] = 0;
          ArrTemp[5] = 0;
          ArrTemp[6] = result[i].getValue(searchLoad.columns[2]);
          ArrTemp[7] = result[i].getValue(searchLoad.columns[3]);

          var tempMon = parseFloat(ArrTemp[6]) - parseFloat(ArrTemp[7]);
          if (tempMon >= 0) {
            ArrTemp[8] = tempMon.toFixed(2);
            ArrTemp[9] = 0;
          } else {
            ArrTemp[8] = 0;
            ArrTemp[9] = (
              -1 * parseFloat(ArrTemp[6]) +
              parseFloat(ArrTemp[7])
            ).toFixed(2);
          }

          if (result[i].getValue(searchLoad.columns[4]) >= 0) {
            ArrTemp[2] = result[i].getValue(searchLoad.columns[4]);
            ArrTemp[3] = 0;
          } else {
            ArrTemp[2] = 0;
            ArrTemp[3] = Math.abs(result[i].getValue(searchLoad.columns[4]));
          }
          if (tipo == 2) {
            ArrTemp[14] = result[i].getValue(searchLoad.columns[6]);
            ArrTemp[15] = result[i].getValue(searchLoad.columns[7]);
          }
          ArrData[i] = ArrTemp;
        }
        // Quiebre de 1000 en 1000
        initMinDoc = initMaxDoc;
        initMaxDoc += 1000;
        if (intLength < 1000) {
          log.error("final");
          busqStop = true;
        }
      } else {
        busqStop = true;
      }
    }

    return true;
  }

  /*****************************************************
   * Carga la busqueda de Saldos MOvimientos
   * Name : NuSuite PE - Trial Balance - Movements
   * ID   : customsearch_ns_pe_trial_balance
   *************************************************** */
  function obtieneResultadosMovimientos(
    scriptParameters,
    auxiliaryRecords,
    tipo
  ) {
    log.error("Empieza", "obtieneResultadosMovimientos");
    var searchId;

    switch (tipo) {
      case 1: {
        //MOVIMIENTOS
        searchId = "customsearch_ns_pe_eeff_trial_balance"; //customsearch_ns_pe_trial_balance
        break;
      }
      case 2: {
        //MOVIMIENTOS CON CLASE Y/O DPTO
        searchId = "customsearch_ns_pe_eeff_tri_bal_cd"; //customsearch_ns_pe_eeff_tri_bal_cd - customsearch_ns_pe_trial_balance_classdp
        break;
      }
    }

    var searchLoad = search.load({
      id: searchId,
    });
    var filters = searchLoad.filters;
    var filterOne = search.createFilter({
      name: "postingperiod",
      operator: search.Operator.ONORBEFORE,
      values: scriptParameters.periodId,
    });

    var filterTwo = search.createFilter({
      name: "subsidiary",
      operator: search.Operator.ANYOF,
      values: scriptParameters.subsidiaryId,
    });
    filters.push(filterOne);
    filters.push(filterTwo);
    var initMinDoc = 0;
    var initMaxDoc = 1000;
    var resultSet = searchLoad.run(); //.each(function(result) {
    var busqStop = false;
    var superaMemoria = false;
    var filAuxiliar = 0;

    while (!busqStop) {
      var result = resultSet.getRange({
        start: initMinDoc,
        end: initMaxDoc,
      });
      if (result != null && result != "") {
        var intLength = result.length;
        for (var i = 0; i < intLength; i++) {
          // Cantidad de lienas
          filAuxiliar++;
          //var itemName1 = result[i].getValue(searchLoad.columns[0]);
          //log.error('tipoCuenta',result[i].getValue(searchLoad.columns[4]));

          for (var j = 0; j < ArrData.length; j++) {
            var existe = false;
            //log.error('Data Comparar',ArrData[j][0]+' - '+result[i].getValue(searchLoad.columns[0]));
            if (ArrData[j][0] == result[i].getValue(searchLoad.columns[0])) {
              /*
                                  if(result[i].getValue(searchLoad.columns[3])>0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==1){
                                    log.error('Tipo 1');
                                      ArrData[j][4]=result[i].getValue(searchLoad.columns[3]);
                                      ArrData[j][5]='0.00';
                                  }
                                  if(result[i].getValue(searchLoad.columns[3])<=0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==2){
                                    log.error('Tipo 2');
                                      ArrData[j][4]='0.00';
                                      ArrData[j][5]=result[i].getValue(searchLoad.columns[3])*-1;
  
                                  }
                                  if(result[i].getValue(searchLoad.columns[3])<=0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==1){
                                    log.error('Tipo 3');
                                      ArrData[j][4]=result[i].getValue(searchLoad.columns[3]);
                                      ArrData[j][5]='0.00';
                                  }
                                  if(result[i].getValue(searchLoad.columns[3])>0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==2){
                                    log.error('Tipo 4');
                                      ArrData[j][4]='0.00';
                                      ArrData[j][5]=result[i].getValue(searchLoad.columns[3])*-1;
  
                                  }
                                  */
              ArrData[j][4] = result[i].getValue(searchLoad.columns[1]);
              ArrData[j][5] = result[i].getValue(searchLoad.columns[2]);

              //ArrData[j][5]=result[i].getValue(searchLoad.columns[2]);
              ArrData[j][6] =
                parseFloat(ArrData[j][2]) + parseFloat(ArrData[j][4]);
              ArrData[j][7] =
                parseFloat(ArrData[j][3]) + parseFloat(ArrData[j][5]);

              var tempMon =
                parseFloat(ArrData[j][6]) - parseFloat(ArrData[j][7]);
              if (tempMon >= 0) {
                ArrData[j][8] = tempMon.toFixed(2);
                ArrData[j][9] = 0;
              } else {
                ArrData[j][8] = 0;
                ArrData[j][9] = (
                  -1 * parseFloat(ArrData[j][6]) +
                  parseFloat(ArrData[j][7])
                ).toFixed(2);
              }
              if (ArrData[j][4] == 0) {
                ArrData[j][4] = 0;
              }
              if (ArrData[j][5] == 0) {
                ArrData[j][5] = 0;
              }
              if (ArrData[j][6] == 0) {
                ArrData[j][6] = 0;
              }
              if (ArrData[j][7] == 0) {
                ArrData[j][7] = 0;
              }
              if (tipo == 2) {
                ArrData[j][14] = result[i].getValue(searchLoad.columns[6]);
                ArrData[j][15] = result[i].getValue(searchLoad.columns[7]);
              }

              existe = true;
              break;
            }
          }
          if (!existe) {
            var ca = ArrData.length;
            var ArrTemp = new Array();
            ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
            ArrTemp[1] = result[i].getValue(searchLoad.columns[5]);
            ArrTemp[2] = 0;
            ArrTemp[3] = 0;
            ArrTemp[4] = result[i].getValue(searchLoad.columns[1]);
            ArrTemp[5] = result[i].getValue(searchLoad.columns[2]);
            ArrTemp[6] = ArrTemp[4];
            ArrTemp[7] = ArrTemp[5];
            var tempMon = parseFloat(ArrTemp[6]) - parseFloat(ArrTemp[7]);
            if (tempMon >= 0) {
              ArrTemp[8] = tempMon.toFixed(2);
              ArrTemp[9] = 0;
            } else {
              ArrTemp[8] = 0;
              ArrTemp[9] = (
                -1 * parseFloat(ArrTemp[6]) +
                parseFloat(ArrTemp[7])
              ).toFixed(2);
            }

            ArrData[ca] = ArrTemp;
          }
        }
        // Quiebre de 1000 en 1000
        initMinDoc = initMaxDoc;
        initMaxDoc += 1000;
        if (intLength < 1000) {
          busqStop = true;
        }
      } else {
        busqStop = true;
      }
    }

    return true;
  }
  /*****************************************************
   * Carga la busqueda de Saldos MOvimientos
   * Name : NuSuite PE - Trial Balance - General Balance y PL
   * ID   : customsearch_ns_pe_trial_balance_si_2
   *************************************************** */
  function obtieneResultadosGeneralBalance(
    scriptParameters,
    auxiliaryRecords,
    tipo
  ) {
    var searchId;

    switch (tipo) {
      case 1: {
        //SALDOS 2
        searchId = "customsearch_ns_pe_eeff_tria_balanc_si_2"; //customsearch_pe_trial_balance_si_2
        break;
      }
      case 2: {
        //SALDOS 2 CON CLASE Y/O DPTO
        searchId = "customsearch_ns_pe_eeff_tri_bal_si_2cd"; //customsearch_ns_pe_trial_balance_si_2cd
        break;
      }
    }

    var searchLoad = search.load({
      id: searchId,
    });
    var filters = searchLoad.filters;
    var hoy = new Date();
    var f = format.parse({
      value: hoy,
      type: format.Type.DATE,
    });
    var filterOne = search.createFilter({
      name: "enddate",
      join: "accountingperiod",
      operator: search.Operator.ONORBEFORE,
      values: auxiliaryRecords.period.endDate,
    });

    var filterTwo = search.createFilter({
      name: "subsidiary",
      operator: search.Operator.ANYOF,
      values: scriptParameters.subsidiaryId,
    });
    filters.push(filterOne);
    filters.push(filterTwo);
    var initMinDoc = 0;
    var initMaxDoc = 1000;
    var resultSet = searchLoad.run(); //.each(function(result) {
    var busqStop = false;
    var superaMemoria = false;
    var filAuxiliar = 0;

    var ArrActivo = [
      10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28,
      30, 31, 32, 33, 34, 35, 36, 37, 38,
    ];
    var ArrPasivo = [
      40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57,
      58, 59, 19, 29, 39,
    ];
    var ArrGanancia = [70, 71, 72, 73, 75, 76, 77, 78];
    var ArrPerdida = [60, 61, 62, 63, 64, 65, 66, 67, 68, 74];

    //var existe=false
    while (!busqStop) {
      var result = resultSet.getRange({
        start: initMinDoc,
        end: initMaxDoc,
      });
      if (result != null && result != "") {
        var intLength = result.length;
        for (var i = 0; i < intLength; i++) {
          // Cantidad de lienas
          filAuxiliar++;
          //var itemName1 = result[i].getValue(searchLoad.columns[0]);
          var existe = false;
          for (var j = 0; j < ArrData.length; j++) {
            if (ArrData[j][0] == result[i].getValue(searchLoad.columns[0])) {
              if (result[i].getValue(searchLoad.columns[1]) == ".00") {
                ArrData[j][10] = 0;
              } else {
                ArrData[j][10] = result[i].getValue(searchLoad.columns[1]);
              }

              if (result[i].getValue(searchLoad.columns[2]) == ".00") {
                ArrData[j][11] = 0;
              } else {
                ArrData[j][11] = result[i].getValue(searchLoad.columns[2]);
              }

              if (result[i].getValue(searchLoad.columns[3]) == ".00") {
                ArrData[j][12] = 0;
              } else {
                ArrData[j][12] = result[i].getValue(searchLoad.columns[3]);
              }

              if (result[i].getValue(searchLoad.columns[4]) == ".00") {
                ArrData[j][13] = 0;
              } else {
                ArrData[j][13] = result[i].getValue(searchLoad.columns[4]);
              }

              if (tipo == 2) {
                ArrData[j][14] = result[i].getValue(searchLoad.columns[6]);
                ArrData[j][15] = result[i].getValue(searchLoad.columns[7]);
              }

              existe = true;
              break;
            }
          }

          if (!existe) {
            var ca = ArrData.length;
            var ArrTemp = new Array();
            ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
            ArrTemp[1] = result[i].getValue(searchLoad.columns[5]);
            ArrTemp[2] = 0;
            ArrTemp[3] = 0;
            ArrTemp[4] = 0;
            ArrTemp[5] = 0;
            ArrTemp[6] = 0;
            ArrTemp[7] = 0;
            ArrTemp[8] = 0;
            ArrTemp[9] = 0;
            /*ArrTemp[10] = result[i].getValue(searchLoad.columns[1]);
                            ArrTemp[11] = result[i].getValue(searchLoad.columns[2]);
                            ArrTemp[12] = result[i].getValue(searchLoad.columns[3]);
                            ArrTemp[13] = result[i].getValue(searchLoad.columns[4]);*/
            ArrTemp[10] = 0;
            ArrTemp[11] = 0;
            ArrTemp[12] = 0;
            ArrTemp[13] = 0;
            ArrData[ca] = ArrTemp;
          }
        }
        // Quiebre de 1000 en 1000
        initMinDoc = initMaxDoc;
        initMaxDoc += 1000;
        if (intLength < 1000) {
          busqStop = true;
        }
      } else {
        busqStop = true;
      }
    }

    return true;
  }

  function obtieneSoloMovimientos(scriptParameters){
    var searchId;

    //MOVIMIENTOS CON CLASE Y/O DPTO
    searchId = "customsearch_ns_pe_eeff_tri_bal_cd"; //  customsearch_ns_pe_trial_balance_classdp

    var searchLoad = search.load({
      id: searchId,
    });
    var filters = searchLoad.filters;
    var filterOne = search.createFilter({
      name: "postingperiod",
      operator: search.Operator.ONORBEFORE,
      values: scriptParameters.periodId,
    });

    var filterTwo = search.createFilter({
      name: "subsidiary",
      operator: search.Operator.ANYOF,
      values: scriptParameters.subsidiaryId,
    });
    filters.push(filterOne);
    filters.push(filterTwo);

    var initMinDoc = 0;
    var initMaxDoc = 1000;
    var resultSet = searchLoad.run(); //.each(function(result) {
    var busqStop = false;
    var superaMemoria = false;
    var filAuxiliar = 0;

    while (!busqStop) {
      var result = resultSet.getRange({
        start: initMinDoc,
        end: initMaxDoc,
      });
      if (result != null && result != "") {
        var intLength = result.length;
        for (let i = 0; i < intLength; i++) {
          // Cantidad de lienas
          filAuxiliar++;

          // Obtiene los valores de la columna
          // columnsDatosInic = objDatosInicialesSearchResult[filDatosInic].getAllColumns();

          // Descripcion del Articulo

          var ArrTemp = new Array();
          ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
          ArrTemp[1] = result[i].getValue(searchLoad.columns[1]);
          ArrTemp[2] = 0;
          ArrTemp[3] = 0;

          /*if (result[i].getValue(searchLoad.columns[2]) == '.00') { 
                            ArrTemp[2] = 0; 
                        } else {
                            ArrTemp[2] = result[i].getValue(searchLoad.columns[2]);
                        }*/

          /*if (result[i].getValue(searchLoad.columns[3]) == '.00') { 
                            ArrTemp[3] = 0; 
                        } else {
                            ArrTemp[3] = result[i].getValue(searchLoad.columns[3]);
                        }*/

          ArrTemp[4] = result[i].getValue(searchLoad.columns[1]);
          ArrTemp[5] = result[i].getValue(searchLoad.columns[2]);
          ArrTemp[6] = result[i].getValue(searchLoad.columns[2]);
          ArrTemp[7] = result[i].getValue(searchLoad.columns[3]);

          var tempMon = parseFloat(ArrTemp[6]) - parseFloat(ArrTemp[7]);
          if (tempMon >= 0) {
            ArrTemp[8] = tempMon.toFixed(2);
            ArrTemp[9] = 0;
          } else {
            ArrTemp[8] = 0;
            ArrTemp[9] = (
              -1 * parseFloat(ArrTemp[6]) +
              parseFloat(ArrTemp[7])
            ).toFixed(2);
          }

          if (result[i].getValue(searchLoad.columns[4]) >= 0) {
            ArrTemp[2] = result[i].getValue(searchLoad.columns[4]);
            ArrTemp[3] = 0;
          } else {
            ArrTemp[2] = 0;
            ArrTemp[3] = Math.abs(result[i].getValue(searchLoad.columns[4]));
          }

          ArrTemp[14] = result[i].getValue(searchLoad.columns[6]); //ClASE
          ArrTemp[15] = result[i].getValue(searchLoad.columns[7]); // DEPARTAMENTO

          
          ArrData.push(ArrTemp);
        }
        // Quiebre de 1000 en 1000
        initMinDoc = initMaxDoc;
        initMaxDoc += 1000;
        if (intLength < 1000) {
          busqStop = true;
        }
      } else {
        busqStop = true;
      }
    }

    return true;
  }

  function secondToLastNotS(string) {
    // Check if the string has at least two characters
    if (string.length < 2) {
      return false;
    }

    // Access the second to last character using string indexing
    const secondToLastChar = string[string.length - 2];

    // Check if the second to last character is a digit and not "S"
    return !isNaN(secondToLastChar) && secondToLastChar !== "S";
  }

  function vincularSaldosOld(rubros, cuentasRubro, ArrData, ArrData2) {
    log.debug("cuentasRubro", cuentasRubro)
    var arrCuentas = new Array();
    var tempSubTotal = 0;
    var Total = 0;
    const acumulador = {};
    const verificador = {};
    for (i = 0; i < rubros.length; i++) { // ANEXO 34
      var tipo = rubros[i].codigo;
      const terminaEnSToT = tipo.endsWith("ST") || tipo.endsWith("T");
      if (!terminaEnSToT) {
        for (j = 0; j < cuentasRubro.length; j++) { // RUBROS X CUENTAS
          var tipo2 = cuentasRubro[j].codigo;

          const terminaEnSToT2 = tipo2.endsWith("ST") || tipo2.endsWith("TO");

          if (terminaEnSToT2) { // Se obvia los "ST" O "T"
            continue;entonce
          }
          // codigo del rubro          codigo del rubro
          if (rubros[i].codigo == cuentasRubro[j].codigo) {

            let hasDepart_o_Clase = cuentasRubro[j].departamento || cuentasRubro[j].clase ? true: false;

            var ctas = cuentasRubro[j].cuenta;
            ctas = ctas.split(",");

            if (hasDepart_o_Clase) {
              
              var departamento = cuentasRubro[j].departamento.split(",");
              var clase = cuentasRubro[j].clase.split(",");
              
              if (departamento.length && departamento[0]) {
                
                for (k = 0; k < ctas.length; k++) {
                  var primero = true;
                  for (let depa of departamento) {

                    let auxItem = {
                      codigo: cuentasRubro[j].codigo.toString(),
                      cuenta: ctas[k],
                      operacion: cuentasRubro[j].operacion,
                      naturaleza: cuentasRubro[j].naturaleza,
                      debehaber: cuentasRubro[j].debehaber,
                      departamento: depa,
                      clase: "",
                    };
                    arrCuentas.push(auxItem);

                    if(clase.length && clase[0]){
                      for (let clas of clase) {
                        auxItem = {
                          codigo: cuentasRubro[j].codigo.toString(),
                          cuenta: ctas[k],
                          operacion: cuentasRubro[j].operacion,
                          naturaleza: cuentasRubro[j].naturaleza,
                          debehaber: cuentasRubro[j].debehaber,
                          departamento: depa,
                          clase: clas,
                        };
                        arrCuentas.push(auxItem);
                        if (primero) {
                          for (let clas of clase) {
                            auxItem = {
                              codigo: cuentasRubro[j].codigo.toString(),
                              cuenta: ctas[k],
                              operacion: cuentasRubro[j].operacion,
                              naturaleza: cuentasRubro[j].naturaleza,
                              debehaber: cuentasRubro[j].debehaber,
                              departamento: "",
                              clase: clas,
                            };
                            arrCuentas.push(auxItem);
                          }
                          primero = false;
                        }
                      }
                    }
                  }
                }
              }else{
                for (k = 0; k < ctas.length; k++) {
                  for (let clas of clase) {
                    auxItem = {
                      codigo: cuentasRubro[j].codigo.toString(),
                      cuenta: ctas[k],
                      operacion: cuentasRubro[j].operacion,
                      naturaleza: cuentasRubro[j].naturaleza,
                      debehaber: cuentasRubro[j].debehaber,
                      departamento: "",
                      clase: clas,
                    };
                    arrCuentas.push(auxItem);
                  }
                }
              }
            } else {
              for (k = 0; k < ctas.length; k++) {
                let auxItem = {
                  codigo: cuentasRubro[j].codigo.toString(),
                  cuenta: ctas[k],
                  operacion: cuentasRubro[j].operacion,
                  naturaleza: cuentasRubro[j].naturaleza,
                  debehaber: cuentasRubro[j].debehaber,
                };
                arrCuentas.push(auxItem);
              }
            }
          }
        }
      } else {
        let auxItem = { codigo: rubros[i].codigo.toString(), cuenta: "" };
        arrCuentas.push(auxItem);
      }
    }
    log.debug("arrCuentas", arrCuentas);
    //log.debug("ArrData", ArrData) //300
    log.debug("ArrData2", ArrData2);

    for (let i = 0; i < arrCuentas.length; i++) {

      var tempCodigo = arrCuentas[i].codigo;
      const terminaEnSToT = tempCodigo.endsWith("ST") || tempCodigo.endsWith("T"); // por rubro
      if (!acumulador.hasOwnProperty(tempCodigo)) {
        acumulador[tempCodigo] = {  // Por codigo del rubro
          total: 0,
        };
        log.debug(tempCodigo, acumulador)
      }
      if (!verificador.hasOwnProperty(tempCodigo)) {
        verificador[tempCodigo] = { 
          depoclas : arrCuentas[i].departamento || arrCuentas[i].clase ? true: false
        };
      }

      //COMIENZA
      if (verificador[tempCodigo].depoclas) {  // agrupado por codigo de rubro, tiene o no depart o clase?
        var opcion = [];
        opcion[0] = (arrCuentas[i].departamento && arrCuentas[i].clase) ? true: false;
        opcion[1] = arrCuentas[i].clase ? true: false;
        opcion[2] = arrCuentas[i].departamento ? true: false;

        var caso;
        for (let p = 0; p < opcion.length; p++) {
          if(opcion[p]){
            caso=p;
            break;
          }
        }

        for (let j = 0; j < ArrData2.length; j++) {
          var cumple = false;
          if (ArrData2[j][0] && (ArrData2[j][departCol] || ArrData2[j][claseCol])) {  // 14 - 15
            const empiezaEnCodeCuenta = ArrData2[j][0].startsWith(arrCuentas[i].cuenta); // 80 -> 8011101
            
            if (empiezaEnCodeCuenta) { 
              
              //log.debug("ArrData2[j][0]",arrCuentas[i].cuenta+" - "+arrCuentas[i].departamento+" - "+arrCuentas[i].clase);
              switch(caso){
                case 0:
                  if (ArrData2[j][departCol] && ArrData2[j][claseCol]) {
                    if (ArrData2[j][departCol] == arrCuentas[i].departamento && ArrData2[j][claseCol] == arrCuentas[i].clase) {
                      cumple = true;
                    }
                  }
                break;
                case 1:
                  if (!ArrData2[j][departCol] && ArrData2[j][claseCol]) {
                    if (ArrData2[j][claseCol] == arrCuentas[i].clase) {
                      cumple = true;
                    }
                  }
                break;
                case 2:
                  if (tempCodigo == "2D0201") {
                    log.debug(caso , arrCuentas[i].departamento+" - "+arrCuentas[i].clase);
                    log.debug(caso , ArrData2[j][departCol]+" - "+ArrData2[j][claseCol]);
                  }
                  if (ArrData2[j][departCol] && !ArrData2[j][claseCol]) { // NO ENTRA AQUI
                    if (ArrData2[j][departCol] == arrCuentas[i].departamento) {
                      
                      cumple = true;
                    }
                  }
                break;
              }
              
              if (cumple) {
                if (tempCodigo = "2D0201") {
                  log.debug(tempCodigo + " - 4",arrCuentas[i].cuenta+" - "+ArrData2[j][movColDebe]+" - "+ArrData2[j][movColHaber]);
                }

                if (!terminaEnSToT) {
                  var DEBE_O_Haber = arrCuentas[i].debehaber; // Debe, Haber o los dos, campo obligatorio
                  if (arrCuentas[i].operacion == "1") { 
                    // Operacion suma, campo obligatorio
                    if (arrCuentas[i].naturaleza == "2") { 
                      // Si es Saldo, campo obligatorio
                      switch (DEBE_O_Haber) {
                        case "1": // Debe
                          acumulador[tempCodigo].total += Number(
                            ArrData2[j][saldoColDebe]  // 8
                          );
                          break;
                        case "2": // Haber
                          acumulador[tempCodigo].total += Number(
                            ArrData2[j][saldoColHaber] // 9
                          );
                          break;
                        case "3": // Debe y Haber
                          acumulador[tempCodigo].total +=
                            Number(ArrData2[j][saldoColDebe]) -
                            Number(ArrData2[j][saldoColHaber]);
                          break;
                      }
                    } else if (arrCuentas[i].naturaleza == "1") { 
                      // Si es Movimiento, campo obligatorio
                      switch (DEBE_O_Haber) {
                        case "1": // Debe
                          acumulador[tempCodigo].total += Number(
                            ArrData2[j][movColDebe] // 4
                          );
                          break;
                        case "2": // Haber
                          acumulador[tempCodigo].total += Number(
                            ArrData2[j][movColHaber] // 5
                          );
                          break;
                        case "3": // Debe y Haber
                          if (tempCodigo = "2D0201") {
                            log.debug(tempCodigo,arrCuentas[i].cuenta+" - "+ArrData2[j][movColDebe]+" - "+ArrData2[j][movColHaber]);
                          }
                          acumulador[tempCodigo].total +=
                            Number(ArrData2[j][movColDebe]) -
                            Number(ArrData2[j][movColHaber]);
                          break;
                      }
                    }
                  } else if (arrCuentas[i].operacion == "2") {
                    // Operacion resta
                    if (arrCuentas[i].naturaleza == "2") {
                      // Si es Saldo, campo obligatorio
                      switch (DEBE_O_Haber) {
                        case "1": // Debe
                          acumulador[tempCodigo].total -= Number(
                            ArrData2[j][saldoColDebe]
                          );
                          break;
                        case "2": // Haber
                          acumulador[tempCodigo].total -= Number(
                            ArrData2[j][saldoColHaber]
                          );
                          break;
                        case "3": // Debe y Haber
                          acumulador[tempCodigo].total -=
                            Number(ArrData2[j][saldoColDebe]) -
                            Number(ArrData2[j][saldoColHaber]);
                          break;
                      }
                    } else if (arrCuentas[i].naturaleza == "1") {
                      // Si es Movimiento, campo obligatorio
                      switch (DEBE_O_Haber) {
                        case "1": // Debe
                          acumulador[tempCodigo].total -= Number(
                            ArrData2[j][movColDebe]
                          );
                          break;
                        case "2": // Haber
                          acumulador[tempCodigo].total -= Number(
                            ArrData2[j][movColHaber]
                          );
                          break;
                        case "3": // Debe y Haber
                          acumulador[tempCodigo].total -=
                            Number(ArrData2[j][movColDebe]) -
                            Number(ArrData2[j][movColHaber]);
                          break;
                      }
                    }
                  }
                  tempSubTotal += acumulador[tempCodigo].total;
                }
      
                if (tempCodigo.endsWith("ST")) {
                  //log.debug("terminaEnSToT", terminaEnSToT);
                  acumulador[tempCodigo].total += tempSubTotal;  // CUANDO LO SUMA, LO HACE EN EL CODGIO SUBTOTAL
                  Total += tempSubTotal;
                  tempSubTotal = 0;
                }
      
                if (terminaEnSToT && secondToLastNotS(tempCodigo)) {
                  // mientras que sea un T
                  acumulador[tempCodigo].total += Total;
                  Total = 0;
                }
              }        
            }
          }
        }
      }else{

        for (let j = 0; j < ArrData.length; j++) {
          
          if (ArrData[j][0]) {
            const empiezaEnCodeCuenta = ArrData[j][0].startsWith(arrCuentas[i].cuenta); // 80 -> 8011101
            if (empiezaEnCodeCuenta) {
            

              if (!terminaEnSToT) {
                var DEBE_O_Haber = arrCuentas[i].debehaber; // Debe, Haber o los dos, campo obligatorio
  
                if (arrCuentas[i].operacion == "1") { 
                  // Operacion suma, campo obligatorio
                  if (arrCuentas[i].naturaleza == "2") {
                    // Si es Saldo, campo obligatorio
                    switch (DEBE_O_Haber) {
                      case "1": // Debe
                        acumulador[tempCodigo].total += Number(
                          ArrData[j][saldoColDebe]
                        );
                        break;
                      case "2": // Haber
                        acumulador[tempCodigo].total += Number(
                          ArrData[j][saldoColHaber]
                        );
                        break;
                      case "3": // Debe y Haber
                        acumulador[tempCodigo].total +=
                          Number(ArrData[j][saldoColDebe]) -
                          Number(ArrData[j][saldoColHaber]);
                        break;
                    }
                  } else if (arrCuentas[i].naturaleza == "1") {  //ESTAMOS ACÁ
                    // Si es Movimiento, campo obligatorio
    
                    switch (DEBE_O_Haber) {
                      case "1": // Debe
                        acumulador[tempCodigo].total += Number(
                          ArrData[j][movColDebe]
                        );
                        break;
                      case "2": // Haber
                        acumulador[tempCodigo].total += Number(
                          ArrData[j][movColHaber]
                        );
                        break;
                      case "3": // Debe y Haber
                        acumulador[tempCodigo].total +=
                          Number(ArrData[j][movColDebe]) -
                          Number(ArrData[j][movColHaber]);
                        break;
                    }
                  }
                } else if (arrCuentas[i].operacion == "2") {
                  // Operacion resta
                  if (arrCuentas[i].naturaleza == "2") {
                    // Si es Saldo, campo obligatorio
                    switch (DEBE_O_Haber) {
                      case "1": // Debe
                        acumulador[tempCodigo].total -= Number(
                          ArrData[j][saldoColDebe]
                        );
                        break;
                      case "2": // Haber
                        acumulador[tempCodigo].total -= Number(
                          ArrData[j][saldoColHaber]
                        );
                        break;
                      case "3": // Debe y Haber
                        acumulador[tempCodigo].total -=
                          Number(ArrData[j][saldoColDebe]) -
                          Number(ArrData[j][saldoColHaber]);
                        break;
                    }
                  } else if (arrCuentas[i].naturaleza == "1") {
                    // Si es Movimiento, campo obligatorio
                    switch (DEBE_O_Haber) {
                      case "1": // Debe
                        acumulador[tempCodigo].total -= Number(
                          ArrData[j][movColDebe]
                        );
                        break;
                      case "2": // Haber
                        acumulador[tempCodigo].total -= Number(
                          ArrData[j][movColHaber]
                        );
                        break;
                      case "3": // Debe y Haber
                        acumulador[tempCodigo].total -=
                          Number(ArrData[j][movColDebe]) -
                          Number(ArrData[j][movColHaber]);
                        break;
                    }
                  }
                }
                tempSubTotal += acumulador[tempCodigo].total;
              }
    
              if (tempCodigo.endsWith("ST")) {
                acumulador[tempCodigo].total += tempSubTotal; // CUANDO LO SUMA, LO HACE EN EL CODGIO SUBTOTAL
                Total += tempSubTotal;
                tempSubTotal = 0;
              }
    
              if (terminaEnSToT && secondToLastNotS(tempCodigo)) {
                // mientras que sea un T
                acumulador[tempCodigo].total += Total;
                Total = 0;
              }
            }
            
          }
        }
      }
    }

    //ACTUALIZAR TOTALIZACIÓN
    const totalizadoFinal = {};
    var i=0;
    var ultimoSubtotal=0;
    var ultimoTotal=0;
    var movimientoAcumulado=0;
    var invertirSigno=false;
    for (const key in acumulador) {
      if (acumulador.hasOwnProperty(key)) {
          //const total = parseFloat(acumulador[key].total).toFixed(2);
          /*if (key==='1D0309' && invertirSigno==false)
            invertirSigno=true;
            let total = acumulador[key].total;
          if (invertirSigno)
            total=total*-1;*/
          
          //MANEJO DE SIGNOS
          //SE DEBERÁ CAMBIAR EL SIGNO A PARTIR DEL RUBRO 1D0309
          //console.log("Llave:", key, "| Total:", total);

            //SE EVALUA SI ES TOTAL / SUBTOTAL O MOVIMIENTO
            let codRubro=key;
            /*if (key === '1D0118' || key=== '1D0315' || key ==='1D0401')
              codRubro+='ST';*/

            if (codRubro.substring(codRubro.length - 1)==="T")
            {
              if (codRubro.substring(key.length - 2)==="ST")
              { 
                //ES SUBTOTAL
                log.debug('subtotal', ultimoSubtotal + ' - ' + movimientoAcumulado);
                totalizadoFinal[key]={"total": movimientoAcumulado};
                //ultimoSubtotal=ultimoSubtotal+movimientoAcumulado;
                ultimoSubtotal=movimientoAcumulado;
                movimientoAcumulado=0;
              }
              else
              {
                //ES TOTAL
                log.debug('total', ultimoTotal + ' - ' + ultimoSubtotal);
                totalizadoFinal[key]={"total": ultimoSubtotal + movimientoAcumulado};
                //movimientoAcumulado=0;
                ultimoSubtotal=ultimoSubtotal+movimientoAcumulado;
                ultimoTotal=ultimoTotal + ultimoSubtotal;
              }
            }
            else{
              totalizadoFinal[key]={"total": total};
              movimientoAcumulado+=total;
            }
          
      }
      i+=1;
    }

    log.debug('acumulador', acumulador);
    log.debug('totalizadoFinal', totalizadoFinal);

    //return acumulador;
    return totalizadoFinal;
    
  }

  function vincularSaldos(rubros, cuentasRubro, ArrData, ArrData2) {
    log.debug("cuentasRubro", cuentasRubro)
    var arrCuentas = new Array();
    var tempSubTotal = 0;
    var Total = 0;
    const acumulador = {};
    const verificador = {};
    for (i = 0; i < rubros.length; i++) { // ANEXO 34
      var tipo = rubros[i].codigo;
      const terminaEnSToT = tipo.endsWith("ST") || tipo.endsWith("T");
      if (!terminaEnSToT) {
        for (j = 0; j < cuentasRubro.length; j++) { // RUBROS X CUENTAS
          var tipo2 = cuentasRubro[j].codigo;

          const terminaEnSToT2 = tipo2.endsWith("ST") || tipo2.endsWith("TO");

          if (terminaEnSToT2) { // Se obvia los "ST" O "T"
            continue;entonce
          }
          // codigo del rubro          codigo del rubro
          if (rubros[i].codigo == cuentasRubro[j].codigo) {

            let hasDepart_o_Clase = cuentasRubro[j].departamento || cuentasRubro[j].clase ? true: false;

            var ctas = cuentasRubro[j].cuenta;
            ctas = ctas.split(",");

            if (hasDepart_o_Clase) {
              
              var departamento = cuentasRubro[j].departamento.split(",");
              var clase = cuentasRubro[j].clase.split(",");
              
              if (departamento.length && departamento[0]) {
                
                for (k = 0; k < ctas.length; k++) {
                  var primero = true;
                  for (let depa of departamento) {

                    let auxItem = {
                      codigo: cuentasRubro[j].codigo.toString(),
                      cuenta: ctas[k],
                      operacion: cuentasRubro[j].operacion,
                      naturaleza: cuentasRubro[j].naturaleza,
                      debehaber: cuentasRubro[j].debehaber,
                      departamento: depa,
                      clase: "",
                    };
                    arrCuentas.push(auxItem);

                    if(clase.length && clase[0]){
                      for (let clas of clase) {
                        auxItem = {
                          codigo: cuentasRubro[j].codigo.toString(),
                          cuenta: ctas[k],
                          operacion: cuentasRubro[j].operacion,
                          naturaleza: cuentasRubro[j].naturaleza,
                          debehaber: cuentasRubro[j].debehaber,
                          departamento: depa,
                          clase: clas,
                        };
                        arrCuentas.push(auxItem);
                        if (primero) {
                          for (let clas of clase) {
                            auxItem = {
                              codigo: cuentasRubro[j].codigo.toString(),
                              cuenta: ctas[k],
                              operacion: cuentasRubro[j].operacion,
                              naturaleza: cuentasRubro[j].naturaleza,
                              debehaber: cuentasRubro[j].debehaber,
                              departamento: "",
                              clase: clas,
                            };
                            arrCuentas.push(auxItem);
                          }
                          primero = false;
                        }
                      }
                    }
                  }
                }
              }else{
                for (k = 0; k < ctas.length; k++) {
                  for (let clas of clase) {
                    auxItem = {
                      codigo: cuentasRubro[j].codigo.toString(),
                      cuenta: ctas[k],
                      operacion: cuentasRubro[j].operacion,
                      naturaleza: cuentasRubro[j].naturaleza,
                      debehaber: cuentasRubro[j].debehaber,
                      departamento: "",
                      clase: clas,
                    };
                    arrCuentas.push(auxItem);
                  }
                }
              }
            } else {
              for (k = 0; k < ctas.length; k++) {
                let auxItem = {
                  codigo: cuentasRubro[j].codigo.toString(),
                  cuenta: ctas[k],
                  operacion: cuentasRubro[j].operacion,
                  naturaleza: cuentasRubro[j].naturaleza,
                  debehaber: cuentasRubro[j].debehaber,
                };
                arrCuentas.push(auxItem);
              }
            }
          }
        }
      } else {
        let auxItem = { codigo: rubros[i].codigo.toString(), cuenta: "" };
        arrCuentas.push(auxItem);
      }
    }
    log.debug("arrCuentas", arrCuentas);
    //log.debug("ArrData", ArrData) //300
    log.debug("ArrData2", ArrData2);

    for (let i = 0; i < arrCuentas.length; i++) {

      var tempCodigo = arrCuentas[i].codigo;
      const terminaEnSToT = tempCodigo.endsWith("ST") || tempCodigo.endsWith("T"); // por rubro
      if (!acumulador.hasOwnProperty(tempCodigo)) {
        acumulador[tempCodigo] = {  // Por codigo del rubro
          total: 0,
        };
        log.debug(tempCodigo, acumulador)
      }
      if (!verificador.hasOwnProperty(tempCodigo)) {
        verificador[tempCodigo] = { 
          depoclas : arrCuentas[i].departamento || arrCuentas[i].clase ? true: false
        };
      }

      //COMIENZA
      if (verificador[tempCodigo].depoclas) {  // agrupado por codigo de rubro, tiene o no depart o clase?
        var opcion = [];
        opcion[0] = (arrCuentas[i].departamento && arrCuentas[i].clase) ? true: false;
        opcion[1] = arrCuentas[i].clase ? true: false;
        opcion[2] = arrCuentas[i].departamento ? true: false;

        var caso;
        for (let p = 0; p < opcion.length; p++) {
          if(opcion[p]){
            caso=p;
            break;
          }
        }

        for (let j = 0; j < ArrData2.length; j++) {
          var cumple = false;
          if (ArrData2[j][0] && (ArrData2[j][departCol] || ArrData2[j][claseCol])) {  // 14 - 15
            const empiezaEnCodeCuenta = ArrData2[j][0].startsWith(arrCuentas[i].cuenta); // 80 -> 8011101
            
            if (empiezaEnCodeCuenta) { 
              
              //log.debug("ArrData2[j][0]",arrCuentas[i].cuenta+" - "+arrCuentas[i].departamento+" - "+arrCuentas[i].clase);
              switch(caso){
                case 0:
                  if (ArrData2[j][departCol] && ArrData2[j][claseCol]) {
                    if (ArrData2[j][departCol] == arrCuentas[i].departamento && ArrData2[j][claseCol] == arrCuentas[i].clase) {
                      cumple = true;
                    }
                  }
                break;
                case 1:
                  if (!ArrData2[j][departCol] && ArrData2[j][claseCol]) {
                    if (ArrData2[j][claseCol] == arrCuentas[i].clase) {
                      cumple = true;
                    }
                  }
                break;
                case 2:
                  if (tempCodigo == "2D0201") {
                    log.debug(caso , arrCuentas[i].departamento+" - "+arrCuentas[i].clase);
                    log.debug(caso , ArrData2[j][departCol]+" - "+ArrData2[j][claseCol]);
                  }
                  if (ArrData2[j][departCol] && !ArrData2[j][claseCol]) { // NO ENTRA AQUI
                    if (ArrData2[j][departCol] == arrCuentas[i].departamento) {
                      
                      cumple = true;
                    }
                  }
                break;
              }
              
              if (cumple) {
                if (tempCodigo = "2D0201") {
                  log.debug(tempCodigo + " - 4",arrCuentas[i].cuenta+" - "+ArrData2[j][movColDebe]+" - "+ArrData2[j][movColHaber]);
                }

                if (!terminaEnSToT) {
                  var DEBE_O_Haber = arrCuentas[i].debehaber; // Debe, Haber o los dos, campo obligatorio
                  if (arrCuentas[i].operacion == "1") { 
                    // Operacion suma, campo obligatorio
                    if (arrCuentas[i].naturaleza == "2") { 
                      // Si es Saldo, campo obligatorio
                      switch (DEBE_O_Haber) {
                        case "1": // Debe
                          acumulador[tempCodigo].total += Number(
                            ArrData2[j][saldoColDebe]  // 8
                          );
                          break;
                        case "2": // Haber
                          acumulador[tempCodigo].total += Number(
                            ArrData2[j][saldoColHaber] // 9
                          );
                          break;
                        case "3": // Debe y Haber
                          acumulador[tempCodigo].total +=
                            Number(ArrData2[j][saldoColDebe]) -
                            Number(ArrData2[j][saldoColHaber]);
                          break;
                      }
                    } else if (arrCuentas[i].naturaleza == "1") { 
                      // Si es Movimiento, campo obligatorio
                      switch (DEBE_O_Haber) {
                        case "1": // Debe
                          acumulador[tempCodigo].total += Number(
                            ArrData2[j][movColDebe] // 4
                          );
                          break;
                        case "2": // Haber
                          acumulador[tempCodigo].total += Number(
                            ArrData2[j][movColHaber] // 5
                          );
                          break;
                        case "3": // Debe y Haber
                          if (tempCodigo = "2D0201") {
                            log.debug(tempCodigo,arrCuentas[i].cuenta+" - "+ArrData2[j][movColDebe]+" - "+ArrData2[j][movColHaber]);
                          }
                          acumulador[tempCodigo].total +=
                            Number(ArrData2[j][movColDebe]) -
                            Number(ArrData2[j][movColHaber]);
                          break;
                      }
                    }
                  } else if (arrCuentas[i].operacion == "2") {
                    // Operacion resta
                    if (arrCuentas[i].naturaleza == "2") {
                      // Si es Saldo, campo obligatorio
                      switch (DEBE_O_Haber) {
                        case "1": // Debe
                          acumulador[tempCodigo].total -= Number(
                            ArrData2[j][saldoColDebe]
                          );
                          break;
                        case "2": // Haber
                          acumulador[tempCodigo].total -= Number(
                            ArrData2[j][saldoColHaber]
                          );
                          break;
                        case "3": // Debe y Haber
                          acumulador[tempCodigo].total -=
                            Number(ArrData2[j][saldoColDebe]) -
                            Number(ArrData2[j][saldoColHaber]);
                          break;
                      }
                    } else if (arrCuentas[i].naturaleza == "1") {
                      // Si es Movimiento, campo obligatorio
                      switch (DEBE_O_Haber) {
                        case "1": // Debe
                          acumulador[tempCodigo].total -= Number(
                            ArrData2[j][movColDebe]
                          );
                          break;
                        case "2": // Haber
                          acumulador[tempCodigo].total -= Number(
                            ArrData2[j][movColHaber]
                          );
                          break;
                        case "3": // Debe y Haber
                          acumulador[tempCodigo].total -=
                            Number(ArrData2[j][movColDebe]) -
                            Number(ArrData2[j][movColHaber]);
                          break;
                      }
                    }
                  }
                  tempSubTotal += acumulador[tempCodigo].total;
                }
      
                if (tempCodigo.endsWith("ST")) {
                  //log.debug("terminaEnSToT", terminaEnSToT);
                  acumulador[tempCodigo].total += tempSubTotal;  // CUANDO LO SUMA, LO HACE EN EL CODGIO SUBTOTAL
                  Total += tempSubTotal;
                  tempSubTotal = 0;
                }
      
                if (terminaEnSToT && secondToLastNotS(tempCodigo)) {
                  // mientras que sea un T
                  acumulador[tempCodigo].total += Total;
                  Total = 0;
                }
              }        
            }
          }
        }
      }else{

        for (let j = 0; j < ArrData.length; j++) {
          
          if (ArrData[j][0]) {
            const empiezaEnCodeCuenta = ArrData[j][0].startsWith(arrCuentas[i].cuenta); // 80 -> 8011101
            if (empiezaEnCodeCuenta) {
            

              if (!terminaEnSToT) {
                var DEBE_O_Haber = arrCuentas[i].debehaber; // Debe, Haber o los dos, campo obligatorio
  
                if (arrCuentas[i].operacion == "1") { 
                  // Operacion suma, campo obligatorio
                  if (arrCuentas[i].naturaleza == "2") {
                    // Si es Saldo, campo obligatorio
                    switch (DEBE_O_Haber) {
                      case "1": // Debe
                        acumulador[tempCodigo].total += Number(
                          ArrData[j][saldoColDebe]
                        );
                        break;
                      case "2": // Haber
                        acumulador[tempCodigo].total += Number(
                          ArrData[j][saldoColHaber]
                        );
                        break;
                      case "3": // Debe y Haber
                        acumulador[tempCodigo].total +=
                          Number(ArrData[j][saldoColDebe]) -
                          Number(ArrData[j][saldoColHaber]);
                        break;
                    }
                  } else if (arrCuentas[i].naturaleza == "1") {  //ESTAMOS ACÁ
                    // Si es Movimiento, campo obligatorio
    
                    switch (DEBE_O_Haber) {
                      case "1": // Debe
                        acumulador[tempCodigo].total += Number(
                          ArrData[j][movColDebe]
                        );
                        break;
                      case "2": // Haber
                        acumulador[tempCodigo].total += Number(
                          ArrData[j][movColHaber]
                        );
                        break;
                      case "3": // Debe y Haber
                        acumulador[tempCodigo].total +=
                          Number(ArrData[j][movColDebe]) -
                          Number(ArrData[j][movColHaber]);
                        break;
                    }
                  }
                } else if (arrCuentas[i].operacion == "2") {
                  // Operacion resta
                  if (arrCuentas[i].naturaleza == "2") {
                    // Si es Saldo, campo obligatorio
                    switch (DEBE_O_Haber) {
                      case "1": // Debe
                        acumulador[tempCodigo].total -= Number(
                          ArrData[j][saldoColDebe]
                        );
                        break;
                      case "2": // Haber
                        acumulador[tempCodigo].total -= Number(
                          ArrData[j][saldoColHaber]
                        );
                        break;
                      case "3": // Debe y Haber
                        acumulador[tempCodigo].total -=
                          Number(ArrData[j][saldoColDebe]) -
                          Number(ArrData[j][saldoColHaber]);
                        break;
                    }
                  } else if (arrCuentas[i].naturaleza == "1") {
                    // Si es Movimiento, campo obligatorio
                    switch (DEBE_O_Haber) {
                      case "1": // Debe
                        acumulador[tempCodigo].total -= Number(
                          ArrData[j][movColDebe]
                        );
                        break;
                      case "2": // Haber
                        acumulador[tempCodigo].total -= Number(
                          ArrData[j][movColHaber]
                        );
                        break;
                      case "3": // Debe y Haber
                        acumulador[tempCodigo].total -=
                          Number(ArrData[j][movColDebe]) -
                          Number(ArrData[j][movColHaber]);
                        break;
                    }
                  }
                }
                tempSubTotal += acumulador[tempCodigo].total;
              }
    
              if (tempCodigo.endsWith("ST")) {
                acumulador[tempCodigo].total += tempSubTotal; // CUANDO LO SUMA, LO HACE EN EL CODGIO SUBTOTAL
                Total += tempSubTotal;
                tempSubTotal = 0;
              }
    
              if (terminaEnSToT && secondToLastNotS(tempCodigo)) {
                // mientras que sea un T
                acumulador[tempCodigo].total += Total;
                Total = 0;
              }
            }
            
          }
        }
      }
    }

    //ACTUALIZAR TOTALIZACIÓN
    const totalizadoFinal = {};
    var i=0;
    var ultimoSubtotal=0;
    var ultimoTotal=0;
    var subtotalAcumulado=0;
    var movimientoAcumulado=0;
    var invertirSigno=false;
    for (const key in acumulador) {
      if (acumulador.hasOwnProperty(key)) {
          //const total = parseFloat(acumulador[key].total).toFixed(2);
          /*if (key==='1D0309' && invertirSigno==false)
            invertirSigno=true;
            let total = acumulador[key].total;
          if (invertirSigno)
            total=total*-1;*/
          
          //MANEJO DE SIGNOS
          //SE DEBERÁ CAMBIAR EL SIGNO A PARTIR DEL RUBRO 1D0309
          //console.log("Llave:", key, "| Total:", total);

            //SE EVALUA SI ES TOTAL / SUBTOTAL O MOVIMIENTO
            let codRubro=key;
            /*if (key === '1D0118' || key=== '1D0315' || key ==='1D0401')
              codRubro+='ST';*/

            if (codRubro.substring(codRubro.length - 1)==="T")
            {
              if (codRubro.substring(key.length - 2)==="ST")
              { 
                //ES SUBTOTAL
                log.debug('subtotal', ultimoSubtotal + ' - ' + movimientoAcumulado);
                totalizadoFinal[key]={"total": movimientoAcumulado};
                //ultimoSubtotal=ultimoSubtotal+movimientoAcumulado;
                ultimoSubtotal= movimientoAcumulado;
                subtotalAcumulado+=ultimoSubtotal;
                movimientoAcumulado=0;
              }
              else
              {
                //ES TOTAL
                log.debug('total', ultimoTotal + ' - ' + ultimoSubtotal);
                totalizadoFinal[key]={"total": subtotalAcumulado + movimientoAcumulado};
                ultimoTotal=ultimoTotal + ultimoSubtotal;
                ultimoSubtotal=ultimoSubtotal+movimientoAcumulado;
                movimientoAcumulado=0;

              }
            }
            else{
              totalizadoFinal[key]={"total": total};
              movimientoAcumulado+=total;
            }
          
      }
      i+=1;
    }

    log.debug('acumulador', acumulador);
    log.debug('totalizadoFinal', totalizadoFinal);

    //return acumulador;
    return totalizadoFinal;
    
  }

  function separarCuentas(cuentasRubro){
    let arr = [];
    for (let i = 0; i < cuentasRubro.length; i++) {
      let cuentas = cuentasRubro[i].cuenta.split(",");
      for (let j = 0; j < cuentas.length; j++) {
        let account = search.lookupFields({
          type: search.Type.ACCOUNT,
          id: cuentas[j],
          columns: ["number"],
        });
        arr.push({
          codigo: cuentasRubro[i].codigo,
          cuenta: account.number,
          operacion: cuentasRubro[i].operacion,
          naturaleza: cuentasRubro[i].naturaleza,
          debehaber: cuentasRubro[i].debehaber,
          departamento: cuentasRubro[i].departamento,
          clase: cuentasRubro[i].clase
        })
      }
    }
    log.debug("cuentas separadas", arr)
    return arr;
  }

  return {
    execute,
  };
});