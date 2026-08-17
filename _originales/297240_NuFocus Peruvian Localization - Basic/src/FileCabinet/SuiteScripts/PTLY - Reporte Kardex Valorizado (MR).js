/**
*@NApiVersion 2.1
*@NScriptType MapReduceScript
*/
/*
* Author: Partnersly S.A
* Date: January 2025
* Details: Script encargado de generar reporte Kardex Valorizado de acuerdo a los parametros ingresados por el Sutielet que envia la solicitud de procesamiento.
*/
define([`N/search`, `N/runtime`, `N/file`, `N/record`, `N/format`], function (search, runtime, file, record, format) {

    function getInputData(context) {

        const proceso = `PTLY - Reporte Kardex Valorizado (MR) - getInputData`; // Nombre de proceso para logs
        log.debug(proceso, 'INICIO');
        let dataProcesar = [];

        try {

            const curScript = runtime.getCurrentScript();
            const subsidiaryParameter = curScript.getParameter({ name: `custscript_ptly_rep_kard_val_1` });
            const periodParameter = curScript.getParameter({ name: `custscript_ptly_rep_kard_val_2` });
            const formatoParameter = limpiarString(curScript.getParameter({ name: `custscript_ptly_rep_kard_val_3` }).toLowerCase());

            let scriptParameters = {
                subsidiary: subsidiaryParameter,
                period: periodParameter,
                formato: formatoParameter
            }

            log.debug(proceso, `31. Script Parameters: ${JSON.stringify(scriptParameters)}`);

            if (!isEmpty(subsidiaryParameter) && !isEmpty(periodParameter)) {

                let subsidiaryData = getSubsidiaryData(subsidiaryParameter);
                log.debug(proceso, `36. Subsidiary Data (${subsidiaryData.length}): ${JSON.stringify(subsidiaryData)}`);

                if (subsidiaryData.length > 0) {

                    let subsidiaryRuc = subsidiaryData[0].taxidnum;
                    let subsidiaryElimination = subsidiaryData[0].iselimination;
                    let indicadorOperaciones = subsidiaryElimination == true ? 0 : 1;

                    let accountingPeriodData = getPeriodData(periodParameter);
                    log.debug(proceso, `45. Accounting Period Data (${accountingPeriodData.length}): ${JSON.stringify(accountingPeriodData)}`);

                    if (accountingPeriodData.length > 0) {

                        let mesSplit = accountingPeriodData[0].startdate.split("/");
                        let dia = mesSplit[0];
                        let mes = mesSplit[1];
                        let año = mesSplit[2];

                        if (dia.length == 1) {
                            dia = `0${dia}`;
                        }

                        if (mes.length == 1) {
                            mes = `0${mes}`;
                        }

                        let fechaDesdeString = `${dia}/${mes}/${año}`;

                        log.debug(proceso, `64. Fecha Inicio Periodo: ${fechaDesdeString}`);

                        if (!isEmpty(año) && !isEmpty(mes)) {

                            let formatName = 'txt'

                            if (formatoParameter == 'csv') {
                                formatName = 'csv';
                            }

                            let fileName = `LE${subsidiaryRuc}${año}${mes}0013010000${indicadorOperaciones}{ind_contenido}11_{numero_unico}_{numero_secuencial}.${formatName}`;
                            log.debug(proceso, `75. File Name Preset: ${fileName}`);

                            let locationsData = getLocationsData(subsidiaryParameter);
                            log.debug(proceso, `78. Locations Data (${locationsData.length}): ${JSON.stringify(locationsData)}`);

                            if (locationsData.length > 0) {

                                let locationIds = locationsData.map(element => element.internal_id);
                                let locationAnnexes = [... new Set(locationsData.map(element => element.annex))];
                                log.debug(proceso, `84. Locations (${locationIds.length}): ${JSON.stringify(locationIds)}`);
                                log.debug(proceso, `85. Locations Annexes (${locationAnnexes.length}): ${JSON.stringify(locationAnnexes)}`);

                                if (locationIds.length > 0) {

                                    let getData = getDataMain(subsidiaryParameter);
                                    log.debug(proceso, `90. Data: (${getData.length})`);

                                    if (getData.length > 0) {

                                        dataProcesar = getData;

                                        if (dataProcesar.length > 0) {

                                            let currentTime = getCurrentTime();
                                            let firstLogFileName = fileName.replace("{ind_contenido}", "1").replace("{numero_unico}", currentTime).replace("{numero_secuencial}", "1");

                                            let logRecResult = createLogRecord(scriptParameters, null, firstLogFileName);

                                            if (!isEmpty(logRecResult)) {
                                                dataProcesar.forEach(element => {
                                                    element.first_log_id = logRecResult;
                                                    element.file_name_preset = fileName;
                                                    element.period_date = fechaDesdeString;
                                                    element.locations_ids = locationIds;
                                                    element.locations_annexes = locationAnnexes
                                                });
                                            }
                                        }
                                    }
                                }
                            }
                            else {
                                log.error(proceso, `117. Error: no se pudo obtener informacion de anexos de la subsidiaria.`);
                            }
                        }
                        else {
                            log.error(proceso, `121. Error: algo salio mal al obtener el año y el mes del periodo reportado.`);
                        }
                    }
                    else {
                        log.error(proceso, `125. Error: no se pudo obtener informacion de periodo reportado.`);
                    }
                }
                else {
                    log.error(proceso, `129. Error: no se pudo obtener informacion de subsidiaria reportada.`);
                }
            }
            else {
                log.error(proceso, `133. Error: no se obtuvo valor de parametros de script.`);
            }
        }
        catch (e) {
            log.error(proceso, `137. Error: ${e.message}`);
        }

        log.debug(proceso, 'FIN');
        return dataProcesar;
    }

    function map(context) {

        const proceso = `PTLY - Reporte Kardex Valorizado (MR) - map`; // Nombre de proceso para logs
        //log.debug(proceso, 'INICIO');

        try {

            let result = JSON.parse(context.value);
            //log.debug(proceso, `152. Result: ${JSON.stringify(result)}`);

            if (!isEmpty(result)) {
                let key = result.internal_id;
                //log.debug(proceso, `156. Key: ${key}`);
                context.write(key, JSON.stringify(result));
            }
        }
        catch (e) {
            log.error(proceso, `161. Error: ${e.message}`);
        }

        //log.debug(proceso, 'FIN');
    }

    function reduce(context) {

        const proceso = `PTLY - Reporte Kardex Valorizado (MR) - reduce`; // Nombre de proceso para logs
        //log.debug(proceso, `170. INICIO`);

        const curScript = runtime.getCurrentScript();
        const subsidiaryParameter = curScript.getParameter({ name: `custscript_ptly_rep_kard_val_1` });
        const periodParameter = curScript.getParameter({ name: `custscript_ptly_rep_kard_val_2` });
        const formatoParameter = limpiarString(curScript.getParameter({ name: `custscript_ptly_rep_kard_val_3` }).toLowerCase());

        let scriptParameters = {
            subsidiary: subsidiaryParameter,
            period: periodParameter,
            formatoParameter: formatoParameter
        }

        let key = context.key;

        if (!isEmpty(context.values[0])) {

            let keyValues = JSON.parse(context.values[0]);
            let firstLog = keyValues.first_log_id;
            let fileNamePreset = keyValues.file_name_preset;
            let periodStartDate = keyValues.period_date;

            //log.debug(proceso, `192. Key: ${key} | Key Values: ${JSON.stringify(keyValues)}`);

            let keyObject = {
                item_id: key,
                locations_data: [],
                first_log_id: firstLog,
                file_name_preset: fileNamePreset,
                period_date: periodStartDate
            }

            //log.debug(proceso, `202. Key: ${key} | Key Object: ${JSON.stringify(keyObject)}`);

            try {

                let locationIds = keyValues.locations_ids;
                let locationAnnexes = keyValues.locations_annexes;
                //log.debug(proceso, `208. Key: ${key} | Locations (${locationIds.length}): ${JSON.stringify(locationIds)}`);
                //log.debug(proceso, `209. Key: ${key} | Locations Annexes (${locationAnnexes.length}): ${JSON.stringify(locationAnnexes)}`);

                let keyLines = getTransactionLines(subsidiaryParameter, periodParameter, key);
                //log.debug(proceso, `212. Key: ${key} | Key Lines (${keyLines.length}): ${JSON.stringify(keyLines)}`);

                let previousData = getPreviousData(key, subsidiaryParameter, periodStartDate, periodParameter);
                //log.debug(proceso, `215. Key: ${key} | Previous Data (${previousData.length}): ${JSON.stringify(previousData)}`);

                if (keyLines.length > 0 || previousData.length > 0) {

                    for (let annex of locationAnnexes) {

                        let locationId = annex;
                        //log.debug(proceso, `222. Key: ${key} | Annex: ${locationId}`);

                        if (!isEmpty(locationId)) {

                            let locationDataObj = {
                                location_annex: locationId,
                                previous_movements: false,
                                current_movements: false,
                                previous_amount: 0,
                                previous_quantity: 0,
                                lines: []
                            }

                            let linesFilterByLocation = keyLines.filter(element => element.location_annex == locationId);
                            //log.debug(proceso, `236. Key: ${key} | Annex: ${locationId} | Lines By Annex (${linesFilterByLocation.length}): ${JSON.stringify(linesFilterByLocation)}`);

                            if (linesFilterByLocation.length > 0) {

                                locationDataObj.current_movements = true;
                                locationDataObj.lines = linesFilterByLocation;

                                locationDataObj.lines.map(element => {
                                    element.main_line = false;
                                    element.process_line = true;
                                    return element;
                                });

                                let firstElementCopy = { ...locationDataObj.lines[0], main_line: true };
                                locationDataObj.lines.unshift(firstElementCopy);
                            }

                            if (previousData.length > 0) {

                                let locationPreviousDataFilter = previousData.filter(element => element.location_annex == locationId);

                                if (locationPreviousDataFilter.length > 0) {

                                    locationDataObj.previous_amount = !isEmpty(locationPreviousDataFilter[0].total_amount) ? parseFloat(locationPreviousDataFilter[0].total_amount) : 0;
                                    locationDataObj.previous_quantity = !isEmpty(locationPreviousDataFilter[0].total_quantity) ? parseFloat(locationPreviousDataFilter[0].total_quantity) : 0;
                                    locationDataObj.previous_movements = true;
                                    //log.debug(proceso, `262. Key: ${key} | Annex: ${locationId} | Previous Data Filter (${locationPreviousDataFilter.length}): ${JSON.stringify(locationPreviousDataFilter)}`);

                                    if (locationDataObj.lines.length == 0) {
                                        let periodSplit = periodStartDate.split('/');
                                        let periodo = periodSplit[2] + periodSplit[1] + '00';
                                        let codigoUnicoOperacion = !isEmpty(keyValues.codigo_unico_operacion) ? keyValues.codigo_unico_operacion + periodo : '';
                                        let numeroCorrelativoAsiento = !isEmpty(keyValues.numero_correlativo_asiento) ? keyValues.numero_correlativo_asiento : '';
                                        let codigoCatalogoUtilizado = !isEmpty(keyValues.codigo_catalogo_utilizado) ? keyValues.codigo_catalogo_utilizado : '';
                                        let tipoExistencia = !isEmpty(keyValues.tipo_existencia) ? keyValues.tipo_existencia : '';
                                        let codigoPropioExistencia = key;
                                        let codigoCatalogoUtilizado2 = codigoCatalogoUtilizado;
                                        let codigoExistenciaCorrespondiente = !isEmpty(keyValues.codigo_existencia_correspondiente) ? keyValues.codigo_existencia_correspondiente : '';
                                        let fechaEmisionDocumento = '';
                                        let tipoDocumento = '00';
                                        let numeroSerieDocumento = '000';
                                        let numeroDocumento = '0';
                                        let tipoOperacionEfectuada = '16'
                                        let descripcionExistencia = !isEmpty(keyValues.descripcion_existencia) ? limpiarString(keyValues.descripcion_existencia) : '';
                                        let codigoUnidadMedida = !isEmpty(keyValues.codigo_unidad_medida) ? keyValues.codigo_unidad_medida : '';
                                        let codigoMetodoValuacionExistencias = !isEmpty(keyValues.codigo_metodo_valuacion_existencias) ? keyValues.codigo_metodo_valuacion_existencias : '';

                                        let lineObj = {
                                            main_line: true,
                                            internal_id: '',
                                            periodo: periodo,
                                            codigo_unico_operacion: codigoUnicoOperacion,
                                            numero_correlativo_asiento: numeroCorrelativoAsiento,
                                            codigo_establecimiento_anexo: locationId,
                                            codigo_catalogo_utilizado: codigoCatalogoUtilizado,
                                            tipo_existencia: tipoExistencia,
                                            codigo_propio_existencia: codigoPropioExistencia,
                                            codigo_catalogo_utilizado_2: codigoCatalogoUtilizado2,
                                            codigo_existencia_correspondiente: codigoExistenciaCorrespondiente,
                                            fecha_emision_documento: fechaEmisionDocumento,
                                            tipo_documento: tipoDocumento,
                                            numero_serie_documento: numeroSerieDocumento,
                                            numero_documento: numeroDocumento,
                                            tipo_operacion_efectuada: tipoOperacionEfectuada,
                                            descripcion_existencia: descripcionExistencia,
                                            codigo_unidad_medida: codigoUnidadMedida,
                                            codigo_metodo_valuacion_existencias: codigoMetodoValuacionExistencias,
                                            estado_operacion: '1'
                                        }

                                        //log.emergency(proceso, `306. Key: ${key} | Annex: ${locationId} | keyObjectLine: ${JSON.stringify(lineObj)}`);

                                        locationDataObj.lines.push(lineObj);
                                    }
                                }
                            }

                            if (locationDataObj.lines.length > 0) {

                                locationDataObj.lines.forEach(element => {
                                    if (element.main_line == true) {
                                        element.fecha_emision_documento = periodStartDate;
                                    }
                                });

                                //log.debug(proceso, `321. Key: ${key} | Annex: ${locationId} | Location Data Obj: ${JSON.stringify(locationDataObj)}`);
                                keyObject.locations_data.push(locationDataObj);
                            }
                        }
                    }

                    if (keyObject.locations_data.length > 0) {

                        keyObject.locations_data.sort((a, b) => {
                            if (a.location_annex < b.location_annex) {
                                return -1;
                            }
                            if (a.location_annex > b.location_annex) {
                                return 1;
                            }
                            return 0;
                        });
                    }

                    let stringifiedObject = JSON.stringify(keyObject);
                    let objectSize = ((stringifiedObject.length * 2) / (1024 * 1024)).toFixed(2);
                    log.debug(proceso, `342. Key: ${key} | Estimated Key Object Size: ${objectSize} MB`);
                    log.emergency(proceso, `343. Key: ${key} | Key Object: ${JSON.stringify(keyObject)}`);

                    try {
                        context.write(key, keyObject);
                    }
                    catch (error) {
                        log.error(proceso, `349. Key: ${key} | Error: ${error.message}`);

                        let errorMsg = error.message;
                        //log.debug(proceso, `352. Error Mesasge: ${errorMsg}`);

                        if (errorMsg.toLowerCase().includes('over 10mb') || errorMsg.toLowerCase().includes('10 mb')) {

                            let itemsResult = [];
                            itemsResult.push(keyObject);

                            if (!isEmpty(firstLog)) {

                                let s = `|`; // Separador

                                if (formatoParameter == 'csv') {
                                    s = `,`;
                                }

                                let fileContent = [];

                                for (let i = 0; i < itemsResult.length; i++) {

                                    let itemId = itemsResult[i].item_id;
                                    let locationsData = itemsResult[i].locations_data;

                                    if (locationsData.length > 0) {

                                        for (let location of locationsData) {

                                            let locationId = location.location_annex;
                                            let linesResult = location.lines;
                                            let locationAmount = location.previous_amount;
                                            let locationQuantity = location.previous_quantity;
                                            let cantidadSaldoFinalTotalizador = 0.00;
                                            let costoTotalSaldoFinalTotalizador = 0.00;

                                            if (linesResult.length > 0) {

                                                for (let b = 0; b < linesResult.length; b++) {

                                                    let mainLine = linesResult[b].main_line;
                                                    let internalId = !isEmpty(linesResult[b].internal_id) ? linesResult[b].internal_id : '';
                                                    let periodo = !isEmpty(linesResult[b].periodo) ? linesResult[b].periodo : '';
                                                    let codigoUnicoOperacion = !isEmpty(linesResult[b].codigo_unico_operacion) ? linesResult[b].codigo_unico_operacion : '';
                                                    let numeroCorrelativoAsiento = !isEmpty(linesResult[b].numero_correlativo_asiento) ? linesResult[b].numero_correlativo_asiento : '';
                                                    let codigoEstablecimientoAnexo = !isEmpty(linesResult[b].codigo_establecimiento_anexo) ? linesResult[b].codigo_establecimiento_anexo : '';
                                                    let codigoCatalogoUtilizado = !isEmpty(linesResult[b].codigo_catalogo_utilizado) ? linesResult[b].codigo_catalogo_utilizado : '';
                                                    let tipoExistencia = !isEmpty(linesResult[b].tipo_existencia) ? linesResult[b].tipo_existencia : '';
                                                    let codigoPropioExistencia = !isEmpty(linesResult[b].codigo_propio_existencia) ? linesResult[b].codigo_propio_existencia : '';
                                                    let codigoCatalogoUtilizado2 = !isEmpty(linesResult[b].codigo_catalogo_utilizado_2) ? linesResult[b].codigo_catalogo_utilizado_2 : '';

                                                    if (codigoCatalogoUtilizado == '9') {
                                                        codigoCatalogoUtilizado2 = '';
                                                    }

                                                    let codigoExistenciaCorrespondiente = !isEmpty(linesResult[b].codigo_existencia_correspondiente) ? linesResult[b].codigo_existencia_correspondiente : '';
                                                    let fechaEmisionDocumento = !isEmpty(linesResult[b].fecha_emision_documento) ? linesResult[b].fecha_emision_documento : '';
                                                    let tipoDocumento = '00';
                                                    let numeroSerieDocumento = '000';
                                                    let numeroDocumento = '0';
                                                    let tipoOperacionEfectuada = '16'
                                                    let descripcionExistencia = !isEmpty(linesResult[b].descripcion_existencia) ? limpiarString(linesResult[b].descripcion_existencia) : '';
                                                    let codigoUnidadMedida = !isEmpty(linesResult[b].codigo_unidad_medida) ? linesResult[b].codigo_unidad_medida : '';
                                                    let codigoMetodoValuacionExistencias = !isEmpty(linesResult[b].codigo_metodo_valuacion_existencias) ? linesResult[b].codigo_metodo_valuacion_existencias : '';
                                                    let lineSequenceNumber = !isEmpty(linesResult[b].line_sequence_number) ? linesResult[b].line_sequence_number : '';
                                                    let cantUnidadesFisicasBienIngresado = 0.00;

                                                    if (!isEmpty(locationQuantity)) {
                                                        cantUnidadesFisicasBienIngresado = locationQuantity;
                                                    }

                                                    let costoUnitarioDelBienIngresado = 0.00;

                                                    if (!isEmpty(locationAmount) && locationAmount != 0 && !isEmpty(locationQuantity) && locationQuantity != 0) {
                                                        costoUnitarioDelBienIngresado = parseFloat(locationAmount / locationQuantity);
                                                    }

                                                    let costoTotalDelBienIngresado = 0.00;

                                                    if (!isEmpty(locationAmount)) {
                                                        costoTotalDelBienIngresado = locationAmount;
                                                    }

                                                    let cantUnidadesFisicasBienRetirado = 0.00;
                                                    let costoUnitarioBienRetirado = 0.00;
                                                    let costoTotalBienRetirado = 0.00;
                                                    let cantUnidadesFisicasSaldoFinal = cantUnidadesFisicasBienIngresado;
                                                    let costoUnitarioSaldoFinal = costoUnitarioDelBienIngresado;
                                                    let costoTotalSaldoFinal = costoTotalDelBienIngresado;
                                                    let estadoOperacion = !isEmpty(linesResult[b].estado_operacion) ? linesResult[b].estado_operacion : '';

                                                    if (mainLine == true) {
                                                        cantidadSaldoFinalTotalizador = locationQuantity;
                                                        costoTotalSaldoFinalTotalizador = locationAmount;
                                                    }
                                                    else {
                                                        //log.debug(proceso, `445. Line: ${b} | Entro en false`);
                                                        codigoUnicoOperacion = `${internalId}${lineSequenceNumber}`;
                                                        numeroCorrelativoAsiento = `M${internalId}`;
                                                        tipoDocumento = !isEmpty(linesResult[b].tipo_documento) ? linesResult[b].tipo_documento : '';
                                                        numeroSerieDocumento = !isEmpty(linesResult[b].numero_serie_documento) ? linesResult[b].numero_serie_documento : '';
                                                        numeroDocumento = !isEmpty(linesResult[b].numero_documento) ? linesResult[b].numero_documento : '';
                                                        tipoOperacionEfectuada = !isEmpty(linesResult[b].tipo_operacion_efectuada) ? linesResult[b].tipo_operacion_efectuada : '';
                                                        cantUnidadesFisicasBienIngresado = !isEmpty(linesResult[b].cant_unidades_fisicas_bien_ingresado) ? parseFloat(linesResult[b].cant_unidades_fisicas_bien_ingresado) : 0.00;
                                                        costoUnitarioDelBienIngresado = !isEmpty(linesResult[b].costo_unitario_del_bien_ingresado) ? parseFloat(linesResult[b].costo_unitario_del_bien_ingresado) : 0.00;
                                                        costoTotalDelBienIngresado = !isEmpty(linesResult[b].costo_total_del_bien_ingresado) ? parseFloat(linesResult[b].costo_total_del_bien_ingresado) : 0.00;
                                                        cantUnidadesFisicasBienRetirado = !isEmpty(linesResult[b].cant_unidades_fisicas_bien_retirado) ? parseFloat(linesResult[b].cant_unidades_fisicas_bien_retirado) : 0.00;
                                                        costoUnitarioBienRetirado = !isEmpty(linesResult[b].costo_unitario_bien_retirado) ? parseFloat(linesResult[b].costo_unitario_bien_retirado) : 0.00;
                                                        costoTotalBienRetirado = !isEmpty(linesResult[b].costo_total_bien_retirado) ? parseFloat(linesResult[b].costo_total_bien_retirado) : 0.00;

                                                        cantidadSaldoFinalTotalizador += cantUnidadesFisicasBienIngresado + cantUnidadesFisicasBienRetirado;
                                                        cantUnidadesFisicasSaldoFinal = cantidadSaldoFinalTotalizador;

                                                        costoTotalSaldoFinalTotalizador = costoTotalSaldoFinalTotalizador + costoTotalDelBienIngresado + costoTotalBienRetirado;
                                                        costoTotalSaldoFinal = costoTotalSaldoFinalTotalizador;
                                                        //log.debug(proceso, `464. Location: ${locationId} | Line: ${b} | costoTotalSaldoFinal: ${costoTotalSaldoFinal} | cantUnidadesFisicasSaldoFinal: ${cantUnidadesFisicasSaldoFinal}`);

                                                        if (costoTotalSaldoFinal != 0 && cantUnidadesFisicasSaldoFinal != 0) {
                                                            costoUnitarioSaldoFinal = Math.abs((costoTotalSaldoFinal / cantUnidadesFisicasSaldoFinal));
                                                        }
                                                        else {
                                                            costoUnitarioSaldoFinal = 0.00;
                                                        }
                                                    }

                                                    let line = `${periodo}${s}${codigoUnicoOperacion}${s}${numeroCorrelativoAsiento}${s}${codigoEstablecimientoAnexo}${s}${codigoCatalogoUtilizado}${s}${tipoExistencia}${s}${codigoPropioExistencia}`;
                                                    line += `${s}${codigoCatalogoUtilizado2}${s}${codigoExistenciaCorrespondiente}${s}${fechaEmisionDocumento}${s}${tipoDocumento}${s}${numeroSerieDocumento}${s}${numeroDocumento}${s}${tipoOperacionEfectuada}`;
                                                    line += `${s}${descripcionExistencia}${s}${codigoUnidadMedida}${s}${codigoMetodoValuacionExistencias}${s}${cantUnidadesFisicasBienIngresado.toFixed(2)}${s}${costoUnitarioDelBienIngresado.toFixed(2)}${s}${costoTotalDelBienIngresado.toFixed(2)}`;
                                                    line += `${s}${cantUnidadesFisicasBienRetirado.toFixed(2)}${s}${costoUnitarioBienRetirado.toFixed(2)}${s}${costoTotalBienRetirado.toFixed(2)}${s}${cantUnidadesFisicasSaldoFinal.toFixed(2)}${s}${costoUnitarioSaldoFinal.toFixed(2)}${s}${costoTotalSaldoFinal.toFixed(2)}`;
                                                    line += `${s}${estadoOperacion}${s}`;

                                                    fileContent.push(line);
                                                }
                                            }
                                        }
                                    }
                                }

                                //log.debug(proceso, `487. Key: ${key} | Lines (${fileContent.length}): ${fileContent}`);

                                if (fileContent.length > 0) {

                                    let checkFirstLogResult = checkFirstLog(firstLog);
                                    log.debug(proceso, `492. First Log Generated: ${JSON.stringify(checkFirstLogResult)}`);
                                    let firstLogName = null;

                                    if (checkFirstLogResult.generated == false) {
                                        firstLogName = checkFirstLogResult.file_name;
                                    }

                                    let generateFullFiles = generateFiles(fileContent, 9400000, fileNamePreset, firstLog, periodParameter, firstLogName, formatoParameter);
                                    log.debug(proceso, `500. Key: ${key} | Generate Files Result: ${JSON.stringify(generateFullFiles)}`);

                                    if (generateFullFiles.error == false) {

                                        let filesResult = generateFullFiles.files;

                                        if (filesResult.length > 0) {

                                            let filesData = getFilesData(filesResult);
                                            //log.debug(proceso, `509. Key: ${key} | Files Data (${filesData.length}): ${JSON.stringify(filesData)}`);

                                            for (let i = 0; i < filesResult.length; i++) {

                                                let fileId = filesResult[i];

                                                if (!isEmpty(fileId)) {

                                                    let fileDataFilter = filesData.filter(element => element.internalid == fileId);

                                                    if (fileDataFilter.length > 0) {

                                                        let fileData = fileDataFilter[0];
                                                        let newFileName = fileDataFilter[0].name;

                                                        if (i == 0) {

                                                            if (checkFirstLogResult.generated == false) {
                                                                let updateLogRecordResult = updateLogRecord(firstLog, fileData, scriptParameters);
                                                                //log.debug(proceso, `528. Key: ${key} | File: ${fileId} | Line: ${i} | Updated Log Record: ${JSON.stringify(updateLogRecordResult)}`);
                                                            }
                                                            else {
                                                                let createLogRecResult = createLogRecord(scriptParameters, fileData, newFileName);
                                                                //log.debug(proceso, `532. Key: ${key} | File: ${fileId} | Line: ${i} | Created Log Record: ${createLogRecResult}`);
                                                            }
                                                        }
                                                        else {
                                                            let createLogRecResult = createLogRecord(scriptParameters, fileData, newFileName);
                                                            //log.debug(proceso, `537. Key: ${key} | File: ${fileId} | Line: ${i} | Created Log Record: ${createLogRecResult}`);
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            catch (e) {
                log.error(proceso, `551. Key: ${key} | Error: ${e.message}`);
            }
        }
        //log.debug(proceso, `554. FIN`);
    }

    function summarize(summary) {

        const proceso = `PTLY - Reporte Kardex Valorizado (MR) - summarize`; // Nombre de proceso para logs
        log.debug(proceso, `560. INICIO`);
        let firstLogId = null;

        try {

            const curScript = runtime.getCurrentScript();
            const subsidiaryParameter = curScript.getParameter({ name: `custscript_ptly_rep_kard_val_1` });
            const periodParameter = curScript.getParameter({ name: `custscript_ptly_rep_kard_val_2` });
            const formatoParameter = limpiarString(curScript.getParameter({ name: `custscript_ptly_rep_kard_val_3` }).toLowerCase());

            let scriptParameters = {
                subsidiary: subsidiaryParameter,
                period: periodParameter
            }

            let itemsResult = [];

            summary.output.iterator().each(function (key, value) {
                let objResp = JSON.parse(value);
                //log.debug(proceso, `579. Key: ${key}`);
                itemsResult.push(objResp);
                return true;
            });

            log.debug(proceso, `584. Items Result: ${itemsResult.length}`);

            if (itemsResult.length > 0) {

                firstLogId = itemsResult[0].first_log_id;
                log.debug(proceso, `589. First Log ID: ${firstLogId}`);
                let fileName = itemsResult[0].file_name_preset;
                log.debug(proceso, `591. fileName: ${fileName}`);
                let periodStartDate = itemsResult[0].period_date;

                if (!isEmpty(firstLogId)) {

                    let s = `|`; // Separador

                    if (formatoParameter == 'csv') {
                        s = `,`;
                    }

                    let fileContent = [];

                    for (let i = 0; i < itemsResult.length; i++) {

                        let itemId = itemsResult[i].item_id;
                        let locationsData = itemsResult[i].locations_data;

                        if (locationsData.length > 0) {

                            for (let location of locationsData) {

                                let locationId = location.location_annex;
                                let linesResult = location.lines;
                                let locationAmount = location.previous_amount;
                                let locationQuantity = location.previous_quantity;
                                let cantidadSaldoFinalTotalizador = 0.00;
                                let costoTotalSaldoFinalTotalizador = 0.00;

                                if (linesResult.length > 0) {

                                    for (let b = 0; b < linesResult.length; b++) {

                                        let mainLine = linesResult[b].main_line;
                                        let internalId = !isEmpty(linesResult[b].internal_id) ? linesResult[b].internal_id : '';
                                        let periodSplit = periodStartDate.split('/');
                                        let periodo = periodSplit[2] + periodSplit[1] + '00';
                                        let codigoUnicoOperacion = !isEmpty(linesResult[b].codigo_unico_operacion) ? linesResult[b].codigo_unico_operacion : '';
                                        let numeroCorrelativoAsiento = !isEmpty(linesResult[b].numero_correlativo_asiento) ? linesResult[b].numero_correlativo_asiento : '';
                                        let codigoEstablecimientoAnexo = !isEmpty(linesResult[b].codigo_establecimiento_anexo) ? linesResult[b].codigo_establecimiento_anexo : '';
                                        let codigoCatalogoUtilizado = !isEmpty(linesResult[b].codigo_catalogo_utilizado) ? linesResult[b].codigo_catalogo_utilizado : '';
                                        let tipoExistencia = !isEmpty(linesResult[b].tipo_existencia) ? linesResult[b].tipo_existencia : '';
                                        let codigoPropioExistencia = !isEmpty(linesResult[b].codigo_propio_existencia) ? linesResult[b].codigo_propio_existencia : '';
                                        let codigoCatalogoUtilizado2 = !isEmpty(linesResult[b].codigo_catalogo_utilizado_2) ? linesResult[b].codigo_catalogo_utilizado_2 : '';

                                        if (codigoCatalogoUtilizado == '9') {
                                            codigoCatalogoUtilizado2 = '';
                                        }

                                        let codigoExistenciaCorrespondiente = !isEmpty(linesResult[b].codigo_existencia_correspondiente) ? linesResult[b].codigo_existencia_correspondiente : '';
                                        let fechaEmisionDocumento = !isEmpty(linesResult[b].fecha_emision_documento) ? linesResult[b].fecha_emision_documento : '';
                                        let tipoDocumento = '00';
                                        let numeroSerieDocumento = '000';
                                        let numeroDocumento = '0';
                                        let tipoOperacionEfectuada = '16'
                                        let descripcionExistencia = !isEmpty(linesResult[b].descripcion_existencia) ? limpiarString(linesResult[b].descripcion_existencia) : '';
                                        let codigoUnidadMedida = !isEmpty(linesResult[b].codigo_unidad_medida) ? linesResult[b].codigo_unidad_medida : '';
                                        let codigoMetodoValuacionExistencias = !isEmpty(linesResult[b].codigo_metodo_valuacion_existencias) ? linesResult[b].codigo_metodo_valuacion_existencias : '';
                                        let lineSequenceNumber = !isEmpty(linesResult[b].line_sequence_number) ? linesResult[b].line_sequence_number : '';
                                        let cantUnidadesFisicasBienIngresado = 0.00;

                                        if (!isEmpty(locationQuantity)) {
                                            cantUnidadesFisicasBienIngresado = locationQuantity;
                                        }

                                        let costoUnitarioDelBienIngresado = 0.00;

                                        if (!isEmpty(locationAmount) && locationAmount != 0 && !isEmpty(locationQuantity) && locationQuantity != 0) {
                                            costoUnitarioDelBienIngresado = parseFloat(locationAmount / locationQuantity);
                                        }

                                        let costoTotalDelBienIngresado = 0.00;

                                        if (!isEmpty(locationAmount)) {
                                            costoTotalDelBienIngresado = locationAmount;
                                        }

                                        let cantUnidadesFisicasBienRetirado = 0.00;
                                        let costoUnitarioBienRetirado = 0.00;
                                        let costoTotalBienRetirado = 0.00;
                                        let cantUnidadesFisicasSaldoFinal = cantUnidadesFisicasBienIngresado;
                                        let costoUnitarioSaldoFinal = costoUnitarioDelBienIngresado;
                                        let costoTotalSaldoFinal = costoTotalDelBienIngresado;
                                        let estadoOperacion = !isEmpty(linesResult[b].estado_operacion) ? linesResult[b].estado_operacion : '';

                                        if (mainLine == true) {
                                            cantidadSaldoFinalTotalizador = locationQuantity;
                                            costoTotalSaldoFinalTotalizador = locationAmount;
                                        }
                                        else {
                                            //log.debug(proceso, `681. Line: ${b} | Entro en false`);
                                            codigoUnicoOperacion = `${internalId}${lineSequenceNumber}`;
                                            numeroCorrelativoAsiento = `M${internalId}`;
                                            tipoDocumento = !isEmpty(linesResult[b].tipo_documento) ? linesResult[b].tipo_documento : '';
                                            numeroSerieDocumento = !isEmpty(linesResult[b].numero_serie_documento) ? linesResult[b].numero_serie_documento : '';
                                            numeroDocumento = !isEmpty(linesResult[b].numero_documento) ? linesResult[b].numero_documento : '';
                                            tipoOperacionEfectuada = !isEmpty(linesResult[b].tipo_operacion_efectuada) ? linesResult[b].tipo_operacion_efectuada : '';
                                            cantUnidadesFisicasBienIngresado = !isEmpty(linesResult[b].cant_unidades_fisicas_bien_ingresado) ? parseFloat(linesResult[b].cant_unidades_fisicas_bien_ingresado) : 0.00;
                                            costoUnitarioDelBienIngresado = !isEmpty(linesResult[b].costo_unitario_del_bien_ingresado) ? parseFloat(linesResult[b].costo_unitario_del_bien_ingresado) : 0.00;
                                            costoTotalDelBienIngresado = !isEmpty(linesResult[b].costo_total_del_bien_ingresado) ? parseFloat(linesResult[b].costo_total_del_bien_ingresado) : 0.00;
                                            cantUnidadesFisicasBienRetirado = !isEmpty(linesResult[b].cant_unidades_fisicas_bien_retirado) ? parseFloat(linesResult[b].cant_unidades_fisicas_bien_retirado) : 0.00;
                                            costoUnitarioBienRetirado = !isEmpty(linesResult[b].costo_unitario_bien_retirado) ? parseFloat(linesResult[b].costo_unitario_bien_retirado) : 0.00;
                                            costoTotalBienRetirado = !isEmpty(linesResult[b].costo_total_bien_retirado) ? parseFloat(linesResult[b].costo_total_bien_retirado) : 0.00;

                                            cantidadSaldoFinalTotalizador += cantUnidadesFisicasBienIngresado + cantUnidadesFisicasBienRetirado;
                                            cantUnidadesFisicasSaldoFinal = cantidadSaldoFinalTotalizador;

                                            costoTotalSaldoFinalTotalizador = costoTotalSaldoFinalTotalizador + costoTotalDelBienIngresado + costoTotalBienRetirado;
                                            costoTotalSaldoFinal = costoTotalSaldoFinalTotalizador;
                                            //log.debug(proceso, `700. Location: ${locationId} | Line: ${b} | costoTotalSaldoFinal: ${costoTotalSaldoFinal} | cantUnidadesFisicasSaldoFinal: ${cantUnidadesFisicasSaldoFinal}`);

                                            if (costoTotalSaldoFinal != 0 && cantUnidadesFisicasSaldoFinal != 0) {
                                                costoUnitarioSaldoFinal = Math.abs((costoTotalSaldoFinal / cantUnidadesFisicasSaldoFinal));
                                            }
                                            else {
                                                costoUnitarioSaldoFinal = 0.00;
                                            }
                                        }

                                        let line = `${periodo}${s}${codigoUnicoOperacion}${s}${numeroCorrelativoAsiento}${s}${codigoEstablecimientoAnexo}${s}${codigoCatalogoUtilizado}${s}${tipoExistencia}${s}${codigoPropioExistencia}`;
                                        line += `${s}${codigoCatalogoUtilizado2}${s}${codigoExistenciaCorrespondiente}${s}${fechaEmisionDocumento}${s}${tipoDocumento}${s}${numeroSerieDocumento}${s}${numeroDocumento}${s}${tipoOperacionEfectuada}`;
                                        line += `${s}${descripcionExistencia}${s}${codigoUnidadMedida}${s}${codigoMetodoValuacionExistencias}${s}${cantUnidadesFisicasBienIngresado.toFixed(2)}${s}${costoUnitarioDelBienIngresado.toFixed(2)}${s}${costoTotalDelBienIngresado.toFixed(2)}`;
                                        line += `${s}${cantUnidadesFisicasBienRetirado.toFixed(2)}${s}${costoUnitarioBienRetirado.toFixed(2)}${s}${costoTotalBienRetirado.toFixed(2)}${s}${cantUnidadesFisicasSaldoFinal.toFixed(2)}${s}${costoUnitarioSaldoFinal.toFixed(2)}${s}${costoTotalSaldoFinal.toFixed(2)}`;
                                        line += `${s}${estadoOperacion}${s}`;

                                        fileContent.push(line);
                                    }
                                }
                            }
                        }
                    }

                    log.debug(proceso, `723. Lines (${fileContent.length}): ${fileContent}`);

                    if (fileContent.length > 0) {

                        let checkFirstLogResult = checkFirstLog(firstLogId);
                        log.debug(proceso, `728. First Log Generated: ${JSON.stringify(checkFirstLogResult)}`);
                        let firstLogName = null;

                        if (checkFirstLogResult.generated == false) {
                            firstLogName = checkFirstLogResult.file_name;
                        }

                        let generateFullFiles = generateFiles(fileContent, 9400000, fileName, firstLogId, periodParameter, firstLogName, formatoParameter);
                        log.debug(proceso, `736. Generate Files Result: ${JSON.stringify(generateFullFiles)}`);

                        if (generateFullFiles.error == false) {

                            let filesResult = generateFullFiles.files;

                            if (filesResult.length > 0) {

                                let filesData = getFilesData(filesResult);
                                log.debug(proceso, `745. Files Data (${filesData.length}): ${JSON.stringify(filesData)}`);

                                for (let i = 0; i < filesResult.length; i++) {

                                    let fileId = filesResult[i];

                                    if (!isEmpty(fileId)) {

                                        let fileDataFilter = filesData.filter(element => element.internalid == fileId);

                                        if (fileDataFilter.length > 0) {

                                            let fileData = fileDataFilter[0];
                                            let newFileName = fileDataFilter[0].name;

                                            if (i == 0) {

                                                if (checkFirstLogResult.generated == false) {
                                                    let updateLogRecordResult = updateLogRecord(firstLogId, fileData, scriptParameters);
                                                    log.debug(proceso, `764. File: ${fileId} | Line: ${i} | Updated Log Record: ${JSON.stringify(updateLogRecordResult)}`);
                                                }
                                                else {
                                                    let createLogRecResult = createLogRecord(scriptParameters, fileData, newFileName);
                                                    log.debug(proceso, `768. File: ${fileId} | Line: ${i} | Created Log Record: ${createLogRecResult}`);
                                                }
                                            }
                                            else {
                                                let createLogRecResult = createLogRecord(scriptParameters, fileData, newFileName);
                                                log.debug(proceso, `773. File: ${fileId} | Line: ${i} | Created Log Record: ${createLogRecResult}`);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                else {
                    log.error(proceso, `783. Error: algo salio mal al obtener el ID interno del primer registro de log.`);
                }
            }
        }
        catch (e) {
            log.error(proceso, `788. Error: ${e.message}`);
        }

        log.debug(proceso, `791. FIN`);
    }

    let isEmpty = (value) => {

        if (value === ``)
            return true;

        if (value === null)
            return true;

        if (value === undefined)
            return true;

        if (value === `undefined`)
            return true;

        if (value === `null`)
            return true;

        return false;
    }

    let checkFirstLog = (firstLogId) => {

        const functionProcess = `PTLY - checkFirstLog()`;
        let responseObj = {
            generated: false,
            file_name: null
        }

        try {

            let firstLogRec = record.load({
                type: 'customrecord_ns_custrec_gen_logs',
                id: firstLogId,
            });

            if (!isEmpty(firstLogRec)) {

                let status = firstLogRec.getValue({
                    fieldId: 'custrecord_ns_status_log'
                });

                let firstLogName = firstLogRec.getValue({
                    fieldId: 'custrecord_ns_report_log'
                });

                responseObj.file_name = firstLogName;

                if (status == 'Generated') {
                    responseObj.generated = true;
                }
            }
        }
        catch (e) {
            log.error(functionProcess, `847. Error: ${e.message}`);
        }

        return responseObj;
    }

    let getDataMain = (subsidiary) => {

        const functionProcess = `PTLY - getDataMain()`

        let data = [];

        try {

            let searchObj = search.load({
                id: `customsearch_ptly_nf_kard_get_item_data`
            });

            if (!isEmpty(subsidiary)) {
                let subsidiaryFilter = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: subsidiary
                });
                searchObj.filters.push(subsidiaryFilter);
            }

            /*if (items.length > 0) {
                let itemsFilter = search.createFilter({
                    name: 'internalid',
                    operator: search.Operator.ANYOF,
                    values: items
                });
                searchObj.filters.push(itemsFilter);
            }*/

            let resultSearch = searchObj.run();
            let completeResultSet = [];
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let result; // temporary variable used to store the result set

            do {
                // fetch one result set
                result = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(result) && result.length > 0) {
                    if (resultIndex == 0) completeResultSet = result;
                    else completeResultSet = completeResultSet.concat(result);
                }
                // increase pointer
                resultIndex = resultIndex + resultStep;
                // once no records are returned we already got all of them
            } while (!isEmpty(result) && result.length > 0 && result.length == 1000)

            for (let j = 0; j < completeResultSet.length; j++) {
                let obj = {};

                for (let k = 0; k < resultSearch.columns.length; k++) {
                    let fixedName = resultSearch.columns[k].label.toLowerCase().replace(/ /g, '_');
                    obj[`${fixedName}`] = completeResultSet[j].getValue(resultSearch.columns[k]);
                }

                data.push(obj)
            }
        }
        catch (e) {
            log.error(functionProcess, `916. Error: ${e.message}`);
        }

        return data;
    }

    let getTransactionLines = (subsidiary, period, item) => {

        const functionProcess = `PTLY - getTransactionLines()`

        let data = [];

        try {

            let searchObj = search.load({
                id: `customsearch_ptly_rep_kard_val`
            });

            if (!isEmpty(subsidiary)) {
                let subsidiaryFilter = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: subsidiary
                });
                searchObj.filters.push(subsidiaryFilter);
            }

            if (!isEmpty(period)) {
                let periodFilter = search.createFilter({
                    name: 'postingperiod',
                    operator: search.Operator.IS,
                    values: period
                });
                searchObj.filters.push(periodFilter);
            }

            if (!isEmpty(item)) {
                let itemFilter = search.createFilter({
                    name: 'item',
                    operator: search.Operator.ANYOF,
                    values: item
                });
                searchObj.filters.push(itemFilter);
            }

            let resultSearch = searchObj.run();
            let completeResultSet = [];
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let result; // temporary variable used to store the result set

            do {
                // fetch one result set
                result = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(result) && result.length > 0) {
                    if (resultIndex == 0) completeResultSet = result;
                    else completeResultSet = completeResultSet.concat(result);
                }
                // increase pointer
                resultIndex = resultIndex + resultStep;
                // once no records are returned we already got all of them
            } while (!isEmpty(result) && result.length > 0 && result.length == 1000)

            for (let j = 0; j < completeResultSet.length; j++) {
                let obj = {};

                for (let k = 0; k < resultSearch.columns.length; k++) {
                    let fixedName = resultSearch.columns[k].label.toLowerCase().replace(/ /g, '_');
                    obj[`${fixedName}`] = completeResultSet[j].getValue(resultSearch.columns[k]);
                }

                data.push(obj)
            }
        }
        catch (e) {
            log.error(functionProcess, `994. Error: ${e.message}`);
        }

        return data;
    }

    let getPreviousData = (itemId, subsidiary, periodDate, period) => {

        const functionProcess = `PTLY - getPreviousData()`

        let data = [];

        try {

            let searchObj = search.load({
                id: `customsearch_ptly_nf_kard_get_prev_sal`
            });

            if (!isEmpty(itemId)) {
                let itemFilter = search.createFilter({
                    name: 'item',
                    operator: search.Operator.ANYOF,
                    values: itemId
                });
                searchObj.filters.push(itemFilter);
            }

            if (!isEmpty(subsidiary)) {
                let subsidiaryFilter = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: subsidiary
                });
                searchObj.filters.push(subsidiaryFilter);
            }

            if (!isEmpty(periodDate)) {
                let periodDateFilter = search.createFilter({
                    name: 'trandate',
                    operator: search.Operator.BEFORE,
                    values: periodDate
                });
                searchObj.filters.push(periodDateFilter);
            }

            if (!isEmpty(period)) {
                let periodFilter = search.createFilter({
                    name: 'formulanumeric',
                    operator: search.Operator.EQUALTO,
                    values: 1,
                    formula: `CASE WHEN {postingperiod.id} = ${period} THEN 0 ELSE 1 END`
                })
                searchObj.filters.push(periodFilter);
            }

            //log.debug(functionProcess, `1049. Search Filters: ${JSON.stringify(searchObj.filters)}`);

            let resultSearch = searchObj.run();
            let completeResultSet = [];
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let result; // temporary variable used to store the result set

            do {
                // fetch one result set
                result = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(result) && result.length > 0) {
                    if (resultIndex == 0) completeResultSet = result;
                    else completeResultSet = completeResultSet.concat(result);
                }
                // increase pointer
                resultIndex = resultIndex + resultStep;
                // once no records are returned we already got all of them
            } while (!isEmpty(result) && result.length > 0 && result.length == 1000)

            for (let j = 0; j < completeResultSet.length; j++) {
                let obj = {};

                for (let k = 0; k < resultSearch.columns.length; k++) {
                    let fixedName = resultSearch.columns[k].label.toLowerCase().replace(/ /g, '_');
                    obj[`${fixedName}`] = completeResultSet[j].getValue(resultSearch.columns[k]);
                }

                data.push(obj)
            }
        }
        catch (e) {
            log.error(functionProcess, `1084. Error: ${e.message}`);
        }

        return data;
    }

    let generateFiles = (data, size, fileNamePreset, firstLogId, period, firstLogName, formato) => {

        const functionProcess = `PTLY - GenerateFiles()`;
        let result = { error: false, message: '', files: [] };
        const curScript = runtime.getCurrentScript();
        var fileCabinetId = curScript.getParameter({
                                name: 'custscript_ns_filecabinet_id'
                            });
        log.audit('fileCabinetId', fileCabinetId)

        try {

            let currentFileNumberResult = getOrSaveCurrentFileNumber(firstLogId, period)

            log.debug(functionProcess, `1099. Current File Number: ${currentFileNumberResult}`);

            if (isEmpty(currentFileNumberResult)) {
                currentFileNumberResult = 1;
            }

            if (!isEmpty(currentFileNumberResult)) {

                const s = ',';
                const headers = `Periodo${s}Codigo Unico de la Operacion${s}Numero correlativo del asiento contable${s}Codigo de establecimiento anexo${s}Codigo del catalogo utilizado${s}Tipo de existencia${s}Codigo propio de la existencia${s}Codigo del catalogo utilizado.${s}Codigo de la existencia${s}Fecha de emision del documento${s}Tipo del documento${s}Numero de serie del documento${s}Numero del documento${s}Tipo de operacion efectuada${s}Descripcion de la existencia${s}Codigo de la unidad de medida${s}Codigo del Metodo de valuacion de existencias aplicado${s}Cantidad de unidades fisicas del bien ingresado${s}Costo unitario del bien ingresado${s}Costo total del bien ingresado${s}Cantidad de unidades fisicas del bien retirado${s}Costo unitario del bien retirado${s}Costo total del bien retirado${s}Cantidad de unidades fisicas del saldo final${s}Costo unitario del saldo final${s}Costo total del saldo final${s}Estado de la operacion`;

                //let fileQty = !isEmpty(currentFileNumberResult[0].quantity) ? parseInt(currentFileNumberResult[0].quantity) : 1;
                let fileQty = currentFileNumberResult;
                let i = 0;
                let createFile = true;
                let currentFile = null;
                log.debug(functionProcess, `1115. Lines to Process: ${data.length} | Formato: ${formato}`);

                do {
                    try {

                        let newFileName = '';

                        if (i == 0 && !isEmpty(firstLogName)) {
                            newFileName = firstLogName;
                        }
                        else {
                            let currentTime = getCurrentTime();
                            newFileName = fileNamePreset.replace("{ind_contenido}", "1").replace("{numero_unico}", currentTime).replace("{numero_secuencial}", fileQty);
                        }

                        if (createFile == true) {

                            if (formato == 'csv') {
                                currentFile = file.create({
                                    name: `${newFileName}`,
                                    fileType: file.Type.CSV,
                                    contents: '',
                                    folder: fileCabinetId,
                                    encoding: file.Encoding.UTF_8
                                });

                                currentFile.appendLine({ value: headers });
                            }
                            else {
                                currentFile = file.create({
                                    name: `${newFileName}`,
                                    fileType: file.Type.PLAINTEXT,
                                    contents: '',
                                    folder: fileCabinetId,
                                    encoding: file.Encoding.UTF_8
                                });
                            }
                        }

                        let line = data[i]; // Selecciona la línea actual

                        currentFile.appendLine({
                            value: line
                        });

                        //log.debug(functionProcess, `1160. Line: ${i} | File: ${fileQty} | Line: ${line}`);

                        i++;
                        let currentFileSize = currentFile.size;

                        if (currentFileSize > size) {
                            createFile = true;

                            let fileSave = currentFile.save();

                            if (!isEmpty(fileSave)) {
                                fileQty++;
                                result.files.push(parseInt(fileSave));
                            }

                            currentFile = null;
                        } else {
                            createFile = false;

                            if (i == data.length) {

                                // Linea final
                                let fileSave = currentFile.save();

                                if (!isEmpty(fileSave)) {
                                    fileQty++;
                                    result.files.push(parseInt(fileSave));
                                }
                            }
                        }
                    }
                    catch (er) {
                        log.error(functionProcess, `1192. Error: ${er.message}`);
                        result.error = true;
                        result.message = er.message;
                        break;
                    }
                }
                while (i < data.length);

                if (result.files.length > 0) {
                    let fileNumberUpdate = getOrSaveCurrentFileNumber(firstLogId, period, fileQty);
                    log.debug(functionProcess, `1202. Quantity Update Result: ${fileNumberUpdate}`);
                }
            }
        }
        catch (e) {
            log.error(functionProcess, `1207. Error: ${e.message}`);
            result.error = true;
            result.message = e.message;
        }

        return result;
    }

    let createLogRecord = (params, fileData, fileName) => {

        const functionProcess = `PTLY - createLogRecord()`;
        let recResult = null;

        try {

            let fileUrl = null;

            if (!isEmpty(fileData)) {
                fileUrl = fileData.url;
            }

            let newRecord = record.create({
                type: 'customrecord_ns_custrec_gen_logs',
                isDynamic: true
            });

            if (!isEmpty(newRecord)) {

                newRecord.setValue({
                    fieldId: 'custrecord_ns_subsidiary_log',
                    value: params.subsidiary
                });

                log.debug(functionProcess, `1240. Period: ${params.period}`);

                newRecord.setValue({
                    fieldId: 'custrecord_ns_periodo_log',
                    value: params.period
                });

                newRecord.setValue({
                    fieldId: 'custrecord_ns_book_log',
                    value: 'Kardex - Reg. Inv. Permanente Valorizado 13.1'//'NF - Kardex Valorizado'
                });

                newRecord.setValue({
                    fieldId: 'custrecord_ns_report_log',
                    value: fileName
                });

                newRecord.setValue({
                    fieldId: 'custrecord_ns_kard_file_qty',
                    value: 1
                });

                if (!isEmpty(fileUrl)) {
                    newRecord.setValue({
                        fieldId: 'custrecord_ns_status_log',
                        value: 'Generated'
                    });

                    newRecord.setValue({
                        fieldId: 'custrecord_ns_file_cabinet_log',
                        value: fileUrl + '&_xd=T'
                    });
                }
                else {
                    newRecord.setValue({
                        fieldId: 'custrecord_ns_status_log',
                        value: 'Procesando...'
                    });

                    newRecord.setValue({
                        fieldId: 'custrecord_ns_file_cabinet_log',
                        value: 'Procesando...'
                    });
                }

                recResult = newRecord.save();
                log.debug(functionProcess, `1286. Log Creado: ${recResult}`);
            }
        }
        catch (er) {
            log.error(functionProcess, `1290. Error: ${er.message}`);
        }

        return recResult;
    }

    let updateLogRecord = (recId, fileData, params) => {

        const functionProcess = `PTLY - updateLogRecord()`;
        let recResult = null;

        try {

            let fileUrl = fileData.url;

            if (!isEmpty(fileUrl)) {

                recResult = record.submitFields({
                    type: `customrecord_ns_custrec_gen_logs`,
                    id: recId,
                    values: { 'custrecord_ns_status_log': 'Generated', 'custrecord_ns_file_cabinet_log': fileUrl + '&_xd=T', 'custrecord_ns_periodo_log': params.period }
                })

                log.debug(functionProcess, `1313. Log Actualizado: ${recResult}`);
            }
            else {
                log.error(functionProcess, `1316. Error: no se pudo obtener URL de archivo.`);
            }
        }
        catch (er) {
            log.error(functionProcess, `1320. Error: ${er.message}`);
        }

        return recResult;
    }

    let getFilesData = (filesIds) => {

        const functionProcess = `PTLY - getFilesData()`

        let data = [];

        try {

            let columns = [
                {
                    name: `internalid`
                },
                {
                    name: `name`
                },
                {
                    name: `url`
                },
                {
                    name: `hostedpath`
                }
            ]

            let filters = [
                {
                    name: `internalid`,
                    operator: search.Operator.ANYOF,
                    values: filesIds
                }];

            let searchObj = search.create({
                type: 'file',
                filters: filters,
                columns: columns
            });

            let resultSearch = searchObj.run();
            let completeResultSet = [];
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let result; // temporary variable used to store the result set

            do {
                // fetch one result set
                result = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(result) && result.length > 0) {
                    if (resultIndex == 0) completeResultSet = result;
                    else completeResultSet = completeResultSet.concat(result);
                }
                // increase pointer
                resultIndex = resultIndex + resultStep;
                // once no records are returned we already got all of them
            } while (!isEmpty(result) && result.length > 0 && result.length == 1000)

            for (let j = 0; j < completeResultSet.length; j++) {
                let obj = {};

                for (let k = 0; k < resultSearch.columns.length; k++) {
                    obj[`${resultSearch.columns[k].name}`] = completeResultSet[j].getValue(resultSearch.columns[k]);
                }

                data.push(obj)
            }
        }
        catch (e) {
            log.error(functionProcess, `1394. Error: ${e.message}`);
        }

        return data;
    }

    let getSubsidiaryData = (id) => {

        const functionProcess = `PTLY - getSubsidiaryData()`

        let data = [];

        try {

            let columns = [
                {
                    name: `internalid`
                },
                {
                    name: `name`
                },
                {
                    name: `taxidnum`
                },
                {
                    name: `iselimination`
                }
            ]

            let filters = [
                {
                    name: `internalid`,
                    operator: search.Operator.ANYOF,
                    values: id
                }];

            let searchObj = search.create({
                type: search.Type.SUBSIDIARY,
                columns: columns,
                filters: filters
            });

            let resultSearch = searchObj.run();
            let completeResultSet = [];
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let result; // temporary variable used to store the result set

            do {
                // fetch one result set
                result = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(result) && result.length > 0) {
                    if (resultIndex == 0) completeResultSet = result;
                    else completeResultSet = completeResultSet.concat(result);
                }
                // increase pointer
                resultIndex = resultIndex + resultStep;
                // once no records are returned we already got all of them
            } while (!isEmpty(result) && result.length > 0 && result.length == 1000)

            for (let j = 0; j < completeResultSet.length; j++) {
                let obj = {};

                for (let k = 0; k < resultSearch.columns.length; k++) {
                    obj[`${resultSearch.columns[k].name}`] = completeResultSet[j].getValue(resultSearch.columns[k]);
                }

                data.push(obj)
            }
        }
        catch (e) {
            log.error(functionProcess, `1468. Error: ${e.message}`);
        }

        return data;
    }

    let getPeriodData = (id) => {

        const functionProcess = `PTLY - getPeriodData()`

        let data = [];

        try {

            let columns = [
                {
                    name: `internalid`
                },
                {
                    name: `periodname`
                },
                {
                    name: `startdate`
                },
                {
                    name: `enddate`
                }
            ]

            let filters = [
                {
                    name: `internalid`,
                    operator: search.Operator.ANYOF,
                    values: id
                }];

            let searchObj = search.create({
                type: search.Type.ACCOUNTING_PERIOD,
                columns: columns,
                filters: filters
            });

            let resultSearch = searchObj.run();
            let completeResultSet = [];
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let result; // temporary variable used to store the result set

            do {
                // fetch one result set
                result = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(result) && result.length > 0) {
                    if (resultIndex == 0) completeResultSet = result;
                    else completeResultSet = completeResultSet.concat(result);
                }
                // increase pointer
                resultIndex = resultIndex + resultStep;
                // once no records are returned we already got all of them
            } while (!isEmpty(result) && result.length > 0 && result.length == 1000)

            for (let j = 0; j < completeResultSet.length; j++) {
                let obj = {};

                for (let k = 0; k < resultSearch.columns.length; k++) {
                    obj[`${resultSearch.columns[k].name}`] = completeResultSet[j].getValue(resultSearch.columns[k]);
                }

                data.push(obj)
            }
        }
        catch (e) {
            log.error(functionProcess, `1542. Error: ${e.message}`);
        }

        return data;
    }

    let getLocationsData = (subsidiary) => {

        const functionProcess = `PTLY - getLocationsData()`

        let data = [];

        try {

            let searchObj = search.load({
                id: `customsearch_ptly_rep_kard_val_locations`
            });

            if (!isEmpty(subsidiary)) {
                let subsidiaryFilter = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: subsidiary
                });
                searchObj.filters.push(subsidiaryFilter);
            }

            let resultSearch = searchObj.run();
            let completeResultSet = [];
            let resultIndex = 0;
            let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
            let result; // temporary variable used to store the result set

            do {
                // fetch one result set
                result = resultSearch.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(result) && result.length > 0) {
                    if (resultIndex == 0) completeResultSet = result;
                    else completeResultSet = completeResultSet.concat(result);
                }
                // increase pointer
                resultIndex = resultIndex + resultStep;
                // once no records are returned we already got all of them
            } while (!isEmpty(result) && result.length > 0 && result.length == 1000)

            for (let j = 0; j < completeResultSet.length; j++) {
                let obj = {};

                for (let k = 0; k < resultSearch.columns.length; k++) {
                    let fixedName = resultSearch.columns[k].label.toLowerCase().replace(/ /g, '_');
                    obj[`${fixedName}`] = completeResultSet[j].getValue(resultSearch.columns[k]);
                }

                data.push(obj)
            }
        }
        catch (e) {
            log.error(functionProcess, `1602. Error: ${e.message}`);
        }

        return data;
    }

    let getCurrentTime = () => {
        let currentDate = new Date();
        let now = currentDate.getHours().toString() + currentDate.getMinutes().toString() + currentDate.getSeconds().toString();
        return now;
    }

    let getOrSaveCurrentFileNumber = (firstLogId, period, newNumber) => {

        const functionProcess = `PTLY - getOrSaveCurrentFileNumber()`;

        try {

            let firstLogRec = record.load({
                type: 'customrecord_ns_custrec_gen_logs',
                id: firstLogId,
            });

            if (!isEmpty(firstLogRec)) {

                if (!isEmpty(newNumber)) {

                    firstLogRec.setValue({
                        fieldId: 'custrecord_ns_periodo_log',
                        value: period
                    });

                    firstLogRec.setValue({
                        fieldId: 'custrecord_ns_kard_file_qty',
                        value: newNumber
                    });

                    let recSave = firstLogRec.save();
                    return recSave;
                }
                else {

                    let fileQty = firstLogRec.getValue({
                        fieldId: 'custrecord_ns_kard_file_qty'
                    });

                    return fileQty;
                }
            }
        }
        catch (e) {
            log.error(functionProcess, `1653. Error: ${e.message}`);
        }
    }

    let limpiarString = (value) => {

        const proceso = `PTLY - limpiarString`;

        try {
            const regularExp = /[^a-z0-9 ,]/gi;
            return value.toString().replace(regularExp, ``).replace(/\|/g, '').trim();
        }
        catch (e) {
            log.error(proceso, `1666. Error: ${e.message}`);
        }
    }

    return {
        getInputData: getInputData,
        map: map,
        reduce: reduce,
        summarize: summarize
    }
});