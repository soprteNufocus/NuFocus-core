/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/encode", "N/format", "N/config"],
    function (search, record, email, runtime, log, file, task, encode, format, config) {
        var paramSubsidi = null;
        var subsidi = '';
        var paramPeriodo = null;
        var filterFormat = null;
        var periodstartdate = '';
        var es_13_1 = null;
        var periodenddate = '';
        var periodname = '';
        var anioperiodoend = '';
        var mesperiodo = '';
        var featuresubs;
        var FolderId = '';
        var scriptObj = runtime.getCurrentScript();
        var TituloReporteXLS = '';
        // Modificado 13/06/2016
        var strNameDatosInic = '';
        var strNameDatosMov = '';
        var strNameDatosMovID = '';
        // Arreglos Globales
        var arrdatosIniciales = '';
        var arrdatosMovimientos = '';
        // Cabecera del reporte
        var strTituloReporte = "Periodo,Codigo Unico de la Operacion,Numero correlativo,Codigo de establecimiento,Codigo del catalogo,";
        strTituloReporte += "Tipo de existencia,Codigo propio de la existencia,Codigo de catalogo utilizado,Codigo de la existencia,Fecha de emision del documento de traslado,";
        strTituloReporte += "Tipo del documento de traslado,Numero de serie del documento de traslado, Numero del documento de traslado,";
        strTituloReporte += "Tipo de operacion efectuada, Descripcion de la existencia,Codigo de la unidad de medida,Codigo del Metodo de valuacion de existencias aplicado,";
        strTituloReporte += "Cantidad de unidades fisicas del bien ingresado,Costo unitario del bien ingresado,Costo total del bien ingresado,";
        strTituloReporte += "Cantidad de unidades fisicas del bien retirado,Costo unitario del bien retirado,Costo total del bien retirado,";
        strTituloReporte += "Cantidad de unidades fisicas del saldo final,Costo unitario del saldo final,Costo total del saldo final,";
        strTituloReporte += "Indica el estado de la operacion,Campos de libre utilizacion\r\n";
        // Excel Cabecera y pie

        var ExcelCrea = 'T'
        var resultadoXLS = '';
        var id_log = '';
        var cantLineasExcel = 0;
        var resultadoCSV = '';
        var cantLineasCSV = 0;
        var indeLineasFinal = 0;

        // Variables para calculo de importe
        var saldofinal = 0;
        var costofinal = 0;
        var NroRuc = '';
        var LOGRECORD_ID = 'customrecord_ns_custrec_gen_logs';

        var paramLastID;

        var periodYear;
        var periodMonth;
        var aunHayData = true;

        //var maxLinesSearch = 50000;
        var maxLinesSearch = 2000;

        /*****************************************************
         * Funcion principal la cual llama a demas funciones
         * para generar los archivos y arreglos necesarios
         * para armar el reporte de kardex 
         *************************************************** */
        function execute(context) {
            try {
                ObtenerParametrosYFeatures();

                CrearRecord();

                var ArrSaldoInicial = obtieneResultadosIniciales();

                log.debug('ArrSaldoInicial', ArrSaldoInicial);

                //GuardarFileTemp(ArrSaldoInicial, 'ArrSaldoInicial.txt');

                var ArrMovimientos = obtieneResultadosMovimientos();

                log.debug('ArrMovimientos', ArrMovimientos);

                //GuardarFileTemp(ArrMovimientos, 'ArrMovimientos.txt');

                var ArrFinal = JuntarArreglos(ArrSaldoInicial, ArrMovimientos);

                log.debug('ArrFinal', ArrFinal);

                //GuardarFileTemp(ArrFinal, 'ArrFinal.txt');

                var strFinal = '';

                strFinal = GenerarArchivo(ArrFinal);

                log.audit('strFinal.length', strFinal.length);

                if (filterFormat == 'CSV') {
                    if (strFinal == '') {
                        aunHayData = false;

                        record.submitFields({
                            type: LOGRECORD_ID,
                            id: id_log,
                            values: {
                                custrecord_ns_report_log: 'No hay datos para estos filtros.'
                            }
                        });
                    } else {
                        var FileName = Name_File(paramSubsidi) + '.csv';

                        var strTituloReporte = "Periodo,Codigo Unico de la Operacion,Numero correlativo,Codigo de establecimiento,Codigo del catalogo,";
                        strTituloReporte += "Tipo de existencia,Codigo propio de la existencia,Codigo de catalogo utilizado,Codigo de la existencia,Fecha de emision del documento de traslado,";
                        strTituloReporte += "Tipo del documento de traslado,Numero de serie del documento de traslado, Numero del documento de traslado,";
                        strTituloReporte += "Tipo de operacion efectuada, Descripcion de la existencia,Codigo de la unidad de medida,Codigo del Metodo de valuacion de existencias aplicado,";
                        strTituloReporte += "Cantidad de unidades fisicas del bien ingresado,Costo unitario del bien ingresado,Costo total del bien ingresado,";
                        strTituloReporte += "Cantidad de unidades fisicas del bien retirado,Costo unitario del bien retirado,Costo total del bien retirado,";
                        strTituloReporte += "Cantidad de unidades fisicas del saldo final,Costo unitario del saldo final,Costo total del saldo final,";
                        strTituloReporte += "Indica el estado de la operacion,Campos de libre utilizacion\r\n";

                        strFinal = strTituloReporte + strFinal;

                        var FileFinal = file.create({
                            name: FileName,
                            fileType: file.Type.PLAINTEXT,
                            contents: strFinal,
                            encoding: file.Encoding.UTF8,
                            folder: FolderId,
                            isOnline: true
                        });

                        var Fileid = FileFinal.save();

                        var fileAux = file.load({
                            id: Fileid
                        });

                        record.submitFields({
                            type: LOGRECORD_ID,
                            id: id_log,
                            values: {
                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T'
                            }
                        });
                        record.submitFields({
                            type: LOGRECORD_ID,
                            id: id_log,
                            values: {
                                custrecord_ns_status_log: 'Generated'
                            }
                        });
                        record.submitFields({
                            type: LOGRECORD_ID,
                            id: id_log,
                            values: {
                                custrecord_ns_report_log: FileName
                            }
                        });
                    }
                } else {
                    if (strFinal == '') {
                        aunHayData = false;

                        record.submitFields({
                            type: LOGRECORD_ID,
                            id: id_log,
                            values: {
                                custrecord_ns_report_log: 'No hay datos para estos filtros.'
                            }
                        });
                    } else {
                        var FileName = Name_File(paramSubsidi) + '.txt';

                        var FileFinal = file.create({
                            name: FileName,
                            fileType: file.Type.PLAINTEXT,
                            contents: strFinal,
                            encoding: file.Encoding.UTF8,
                            folder: FolderId,
                            isOnline: true
                        });

                        var Fileid = FileFinal.save();

                        var fileAux = file.load({
                            id: Fileid
                        });

                        record.submitFields({
                            type: LOGRECORD_ID,
                            id: id_log,
                            values: {
                                custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T'
                            }
                        });
                        record.submitFields({
                            type: LOGRECORD_ID,
                            id: id_log,
                            values: {
                                custrecord_ns_status_log: 'Generated'
                            }
                        });
                        record.submitFields({
                            type: LOGRECORD_ID,
                            id: id_log,
                            values: {
                                custrecord_ns_report_log: FileName
                            }
                        });
                    }
                }

                if (aunHayData) {
                    var params = {
                        'custscript_ns_last_id_kardex': paramLastID,
                        'custscript_ns_format_kardex': filterFormat,
                        'custscript_ns_period_kardex': paramPeriodo,
                        'custscript_ns_subsidiary_kardex': paramSubsidi
                    }

                    var redi_sche = task.create({
                        taskType: task.TaskType.SCHEDULED_SCRIPT,
                        scriptId: 'customscript_ns_schedule_kardex_repo_inv',
                        deploymentId: 'customdeploy_ns_schedule_kardex_repo_inv',
                        params: params
                    });

                    //redi_sche.submit();
                }

            } catch (e) {

                record.submitFields({
                    type: LOGRECORD_ID,
                    id: id_log,
                    values: {
                        custrecord_ns_status_log: 'ERROR: ' + e.message
                    }
                });
                log.error("ERROR", e);
            }
        }

        function GuardarFileTemp(ArrFinal, name) {
            var str = '';

            for (var i = 0; i < ArrFinal.length; i++) {
                for (var j = 0; j < ArrFinal[i].length; j++) {
                    str += ArrFinal[i][j] + '|';
                }
                str += '\r\n';
            }

            var FileFinal = file.create({
                name: name,
                fileType: file.Type.PLAINTEXT,
                contents: str,
                encoding: file.Encoding.UTF8,
                folder: FolderId,
                isOnline: true
            });

            FileFinal.save();
        }

        function GenerarArchivoExcel(ArrFinal) {
            var strFinal = '';

            if (('' + periodMonth).length == 1) {
                periodMonth = '0' + periodMonth;
            }

            var lineaPeriodo = '' + periodYear + periodMonth + '00';

            var strTituloReporte = "Periodo|Codigo Unico de la Operacion|Numero correlativo|Codigo de establecimiento|Codigo del catalogo|";
            strTituloReporte += "Tipo de existencia|Codigo propio de la existencia|Codigo de catalogo utilizado|Codigo de la existencia|Fecha de emision del documento de traslado|";
            strTituloReporte += "Tipo del documento de traslado|Numero de serie del documento de traslado| Numero del documento de traslado|";
            strTituloReporte += "Tipo de operacion efectuada| Descripcion de la existencia|Codigo de la unidad de medida|Codigo del Metodo de valuacion de existencias aplicado|";
            strTituloReporte += "Cantidad de unidades fisicas del bien ingresado|Costo unitario del bien ingresado|Costo total del bien ingresado|";
            strTituloReporte += "Cantidad de unidades fisicas del bien retirado|Costo unitario del bien retirado|Costo total del bien retirado|";
            strTituloReporte += "Cantidad de unidades fisicas del saldo final|Costo unitario del saldo final|Costo total del saldo final|";
            strTituloReporte += "Indica el estado de la operacion|Campos de libre utilizacion\r\n";

            strFinal += '<?xml version="1.0" encoding="UTF-8" ?><?mso-application progid="Excel.Sheet"?>';
            strFinal += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
            strFinal += 'xmlns:o="urn:schemas-microsoft-com:office:office" ';
            strFinal += 'xmlns:x="urn:schemas-microsoft-com:office:excel" ';
            strFinal += 'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" ';
            strFinal += 'xmlns:html="http://www.w3.org/TR/REC-html40">';
            strFinal += '<Styles>';
            strFinal += '<Style ss:ID="s21"><Font ss:Bold="1" ss:Size="12" /><Alignment ss:Horizontal="Center" ss:Vertical="Bottom"/></Style>';
            strFinal += '<Style ss:ID="s22"><Font ss:Bold="0"/><Alignment ss:Vertical="Bottom"/></Style>';
            strFinal += '<Style ss:ID="s23"><Font ss:Bold="1"/><Alignment ss:Vertical="Bottom"/><NumberFormat ss:Format="_(* ###0_);_(* \(###0\);_(@_)"/></Style>';
            strFinal += '<Style ss:ID="s24"><NumberFormat ss:Format="_(* ###0_);_(* \(###0\);_(@_)"/></Style>';
            strFinal += '<Style ss:ID="s25"><Alignment ss:Horizontal="Right"/><NumberFormat ss:Format="_(* ###0_);_(* \(###0\);_(@_)"/></Style>';
            strFinal += '</Styles>';
            strFinal += '<Worksheet ss:Name="Sheet1">';
            strFinal += '<Table>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
            strFinal += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';

            //Cabecera
            strFinal += '<Row>';
            strFinal += '<Cell></Cell>';
            strFinal += '<Cell></Cell>';
            strFinal += '<Cell></Cell>';
            strFinal += '<Cell></Cell>';
            strFinal += '<Cell></Cell>';
            strFinal += '<Cell ss:StyleID="s21"><Data ss:Type="String"> REPORTE DE KARDEX VALORIZADO </Data></Cell>';
            strFinal += '</Row>';
            strFinal += '<Row></Row>';
            strFinal += '<Row>';
            strFinal += '<Cell></Cell>';
            strFinal += '<Cell></Cell>';
            strFinal += '<Cell></Cell>';
            strFinal += '<Cell><Data ss:Type="String">' + TituloReporteXLS + '</Data></Cell>';
            strFinal += '</Row>';

            // Dos Lineas en blanco
            strFinal += '<Row></Row>';
            strFinal += '<Row></Row>';
            // Titulo de Movimientos 
            strFinal += '<Row>';

            var arrTitle = strTituloReporte.split('|');

            for (var i = 0; i <= arrTitle.length - 1; i++) {
                strFinal += '<Cell ss:StyleID="s21"><Data ss:Type="String"> ' + arrTitle[i] + ' </Data></Cell>';
            }

            strFinal += '</Row>';

            for (var i = 0; i < ArrFinal.length; i++) {
                var saldofinal = 0;
                var costofinal = 0;

                var col1;
                var col2;
                var col3;
                var col4;
                var col5;
                var col6;
                var col7;
                var col8;
                var col9;
                var col10;
                var col11;
                var col12;
                var col13;
                var col14;
                var col15;
                var col16;
                var col17;
                var col18;
                var col19;
                var col20;
                var col21;
                var col22;
                var col23;
                var col24;
                var col25;
                var col26;

                if (ArrFinal[i].length == 16) {
                    // Saldo Inicial
                    col1 = lineaPeriodo;

                    col2 = 'SI' + parseFloat(ArrFinal[i][1]) + lineaPeriodo;

                    col3 = ('M' + parseFloat(ArrFinal[i][1]) + '' + periodYear + periodMonth).substr(0, 10);

                    if (ArrFinal[i][2] == '' || ArrFinal[i][2] == null || ArrFinal[i][2] == 'NaN' || ArrFinal[i][2] == '- None -') {
                        col4 = '9999';
                    } else {
                        col4 = ArrFinal[i][2];
                    }


                    if (ArrFinal[i][3] == '' || ArrFinal[i][3] == null || ArrFinal[i][3] == 'NaN' || ArrFinal[i][3] == '- None -') {
                        col5 = '9';
                    } else {
                        col5 = ArrFinal[i][3];
                    }

                    if (ArrFinal[i][4] == '' || ArrFinal[i][4] == null || ArrFinal[i][4] == 'NaN' || ArrFinal[i][4] == '- None -') {
                        col6 = '01';
                    } else {
                        col6 = ArrFinal[i][4];
                    }

                    col7 = ArrFinal[i][5].substr(0, 24);

                    if (ArrFinal[i][3] == '' || ArrFinal[i][3] == null || ArrFinal[i][3] == 'NaN' || ArrFinal[i][3] == '- None -') {
                        col8 = '9';
                    } else {
                        col8 = ArrFinal[i][3];
                    }

                    col9 = '01/' + periodMonth + '/' + periodYear;

                    col10 = '00';

                    col11 = '000';

                    col12 = '0';

                    col13 = '99';

                    col14 = ValidarAcentos(ArrFinal[i][7]).substr(0, 80)

                    col15 = ArrFinal[i][8];

                    col16 = ArrFinal[i][9];

                    if (ArrFinal[i][10] == '' || ArrFinal[i][10] == null || ArrFinal[i][10] == 'NaN' || ArrFinal[i][10] == '.00') {
                        col17 = '0.00';
                    } else {
                        col17 = ArrFinal[i][10];
                    }

                    if (ArrFinal[i][11] == '' || ArrFinal[i][11] == null || ArrFinal[i][11] == 'NaN') {
                        col18 = '0.00';
                    } else {
                        col18 = ArrFinal[i][11];
                    }

                    if (ArrFinal[i][12] == '' || ArrFinal[i][12] == null || ArrFinal[i][12] == 'NaN') {
                        col19 = '0.00';
                    } else {
                        col19 = ArrFinal[i][12];
                    }

                    if (ArrFinal[i][13] == '' || ArrFinal[i][13] == null || ArrFinal[i][13] == 'NaN') {
                        col20 = '0.00';
                    } else {
                        col20 = ArrFinal[i][13];
                    }

                    if (ArrFinal[i][14] == '' || ArrFinal[i][14] == null || ArrFinal[i][14] == 'NaN') {
                        col21 = '0.00';
                    } else {
                        col21 = ArrFinal[i][14];
                    }

                    if (ArrFinal[i][15] == '' || ArrFinal[i][15] == null || ArrFinal[i][15] == 'NaN') {
                        col22 = '0.00';
                    } else {
                        col22 = ArrFinal[i][15];
                    }

                    col23 = col17 - col20;
                    saldofinal = col23;

                    if (col23 == '' || col23 == null || col23 == 'NaN') {
                        col23 = '0.00';
                    }

                    col24 = '0.00';

                    col25 = col19 - col22;
                    costofinal = col25;

                    if (col25 == '' || col25 == null || col25 == 'NaN') {
                        col25 = '0.00';
                    }

                    col26 = '1';

                    if (col17 != 0) {
                        col18 = (parseFloat(col19) / parseFloat(col17)).toFixed(2);

                        if (col18 == '' || col18 == null || col18 == 'NaN' || col18 == 0) {
                            col18 = '0.00';
                        }
                    }

                    if (col20 != 0) {
                        col21 = (parseFloat(col22) / parseFloat(col20)).toFixed(2);

                        if (col21 == '' || col21 == null || col21 == 'NaN' || col21 == 0) {
                            col21 = '0.00';
                        }
                    }

                    if (col23 != 0) {
                        col24 = (parseFloat(col25) / parseFloat(col23)).toFixed(2);

                        if (col24 == '' || col24 == null || col24 == 'NaN' || col24 == 0) {
                            col24 = '0.00';
                        }
                    }
                } else {
                    // Movimientos
                    col1 = lineaPeriodo;

                    col2 = ArrFinal[i][3] + ArrFinal[i][2];

                    col3 = 'M' + ArrFinal[i][3] + ArrFinal[i][2];
                    col3 = col3.substr(0, 10);

                    col4 = ArrFinal[i][4];

                    col5 = ArrFinal[i][5];

                    if (col5 == '' || col5 == null || col5 == 'NaN') {
                        col5 = '9';
                    }

                    col6 = ArrFinal[i][6];
                    if (col6 == '' || col6 == null || col6 == 'NaN') {
                        col6 = '01';
                    }

                    col7 = ArrFinal[i][7];
                    if (col7 != '' && col7 != null && col7 != 'NaN') {
                        col7 = col7.substr(0, 24);
                    }

                    col8 = ArrFinal[i][8];

                    col9 = ArrFinal[i][9];

                    if ((ArrFinal[i][13] == '01') || (ArrFinal[i][13] == '02') || (ArrFinal[i][13] == '03') ||
                        (ArrFinal[i][13] == '04') || (ArrFinal[i][13] == '05') || (ArrFinal[i][13] == '06')) {
                        col10 = ArrFinal[i][10];
                    } else {
                        columna10 = '00';
                    }

                    col11 = RellenaTexto(ArrFinal[i][11], 4, 'N');
                    if ((col11 == '' || col11 == null || col11 == 'NaN') && ArrFinal[i][14] == '99') {
                        col11 = '0000';
                    }

                    col12 = ArrFinal[i][12]; // Número del documento
                    if (col12 == '' || col12 == null || col12 == 'NaN') {
                        col12 = '0';
                    }

                    col13 = ArrFinal[i][13]; // Tipo de operación 
                    if (col13 == '' || col13 == null || col13 == 'NaN') {
                        col13 = '0';
                    }

                    col14 = ValidarAcentos(ArrFinal[i][14]); //  Codigo de la unidad de medida 
                    if (col14 != '' && col14 != null && col14 != 'NaN') {
                        col14 = col14.substr(0, 80);
                    }

                    col15 = ArrFinal[i][15];

                    col16 = ArrFinal[i][16];

                    // Kardex - Ingresos
                    col17 = parseFloat(ArrFinal[i][17]).toFixed(2); // Cantidad de unidades fisicas del bien ingresado 
                    if (col17 == '' || col17 == null || col17 == 'NaN') {
                        col17 = '0.00';
                    }

                    col18 = parseFloat(ArrFinal[i][18]).toFixed(2); // Costo unitario del bien ingresado 
                    if (col18 == '' || col18 == null || col18 == 'NaN') {
                        col18 = '0.00';
                    }
                    col19 = parseFloat(ArrFinal[i][19]).toFixed(2); // Costo total del bien ingresado 
                    if (col19 == '' || col19 == null || col19 == 'NaN') {
                        col19 = '0.00';
                    }

                    // Kardex - Salidas
                    col20 = Math.abs(ArrFinal[i][20]); // Cantidad de unidades fisicas del bien retirado 
                    if (col20 == '' || col20 == null || col20 == 'NaN') {
                        col20 = '0.00';
                    }
                    col20 = parseFloat(col20).toFixed(2);

                    col21 = Math.abs(ArrFinal[i][21]); // Costo unitario del bien retirado 
                    if (col21 == '' || col21 == null || col21 == 'NaN') {
                        col21 = '0.00';
                    }
                    col21 = parseFloat(col21).toFixed(2);

                    col22 = Math.abs(ArrFinal[i][22]); // Costo total del bien retirado 	
                    if (col22 == '' || col22 == null || col22 == 'NaN') {
                        col22 = '0.00';
                    }
                    col22 = parseFloat(col22).toFixed(2);

                    // Kardex - Saldo Final
                    saldofinal = parseFloat(saldofinal) + (parseFloat(col17) - parseFloat(col20)); // Cantidad de unidades fisicas del saldo final

                    col23 = (parseFloat(saldofinal)).toFixed(2);
                    if (col23 == '' || col23 == null || col23 == 'NaN') {
                        col23 = '0.00';
                    }

                    col24 = (parseFloat(ArrFinal[i][18]) + parseFloat(ArrFinal[i][21])).toFixed(2); // Costo unitario del saldo final 
                    if (col24 == '' || col24 == null || col24 == 'NaN') {
                        col24 = '0.00';
                    }

                    costofinal = parseFloat(costofinal) + (parseFloat(col19) - parseFloat(col22)); // Costo total del saldo final

                    col25 = parseFloat(costofinal).toFixed(2);
                    if (col25 == '' || col25 == null || col25 == 'NaN') {
                        col25 = '0.00';
                    }

                    col26 = ArrFinal[i][23]; // Indica el estado de la operacion  

                    // Calculo del Costo Unitario
                    if (parseFloat(col17) != 0) {
                        col18 = (parseFloat(col19) / parseFloat(col17)).toFixed(2);
                        if (col18 == '' || col18 == null || col18 == 'NaN' || col18 == 0) {
                            col18 = '0.00';
                        }
                    }
                    if (parseFloat(col20) != 0) {
                        col21 = (parseFloat(col22) / parseFloat(col20)).toFixed(2);
                        if (col21 == '' || col21 == null || col21 == 'NaN' || col21 == 0) {
                            col21 = '0.00';
                        }
                    }
                    if (parseFloat(col23) != 0) {
                        col24 = (parseFloat(col25) / parseFloat(col23)).toFixed(2);
                        if (col24 == '' || col24 == null || col24 == 'NaN' || col24 == 0) {
                            col24 = '0.00';
                        }
                    }
                }

                strFinal += '<Row>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col1 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col2 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col3 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col4 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col5 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col6 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col7 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col8 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col9 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col10 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col11 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col12 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col13 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col14 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col15 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col16 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s25"><Data ss:Type="String"> ' + col17 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s25"><Data ss:Type="String"> ' + col18 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s25"><Data ss:Type="String"> ' + col19 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s25"><Data ss:Type="String"> ' + col20 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s25"><Data ss:Type="String"> ' + col21 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s25"><Data ss:Type="String"> ' + col22 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s25"><Data ss:Type="String"> ' + col23 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s25"><Data ss:Type="String"> ' + col24 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s25"><Data ss:Type="String"> ' + col25 + ' </Data></Cell>';
                strFinal += '<Cell ss:StyleID="s24"><Data ss:Type="String"> ' + col26 + ' </Data></Cell>';
                strFinal += '</Row>';
            }

            // Cierre de archivo Excel
            strFinal += '</Table>';
            strFinal += '</Worksheet>';
            strFinal += '</Workbook>';

            var encodedString = encode.convert({
                string: strFinal,
                inputEncoding: encode.Encoding.UTF_8,
                outputEncoding: encode.Encoding.BASE_64
            });

            return encodedString;
        }

        function GenerarArchivo(ArrFinal) {
            var strFinal = '';

            if (('' + periodMonth).length == 1) {
                periodMonth = '0' + periodMonth;
            }

            var lineaPeriodo = '' + periodYear + periodMonth + '00';

            var separador = '';

            if (filterFormat == 'CSV') {
                separador = ',';
            } else {
                separador = '|';
            }

            for (var i = 0; i < ArrFinal.length; i++) {
                var saldofinal = 0;
                var costofinal = 0;

                var col1;
                var col2;
                var col3;
                var col4;
                var col5;
                var col6;
                var col7;
                var col75;
                var col8;
                var col9;
                var col10;
                var col11;
                var col12;
                var col13;
                var col14;
                var col15;
                var col16;
                var col17;
                var col18;
                var col19;
                var col20;
                var col21;
                var col22;
                var col23;
                var col24;
                var col25;
                var col26;

                log.debug('ArrFinal[' + i + ']', ArrFinal[i]);

                if (ArrFinal[i].length == 17) {
                    // Saldo Inicial

                    col1 = lineaPeriodo;

                    col2 = 'SI' + parseFloat(ArrFinal[i][1]) + lineaPeriodo;

                    col3 = ('M' + parseFloat(ArrFinal[i][1]) + '' + periodYear + periodMonth).substr(0, 10);

                    if (ArrFinal[i][2] == '' || ArrFinal[i][2] == null || ArrFinal[i][2] == 'NaN' || ArrFinal[i][2] == '- None -') {
                        col4 = '9999';
                    } else {
                        col4 = ArrFinal[i][2];
                    }


                    if (ArrFinal[i][3] == '' || ArrFinal[i][3] == null || ArrFinal[i][3] == 'NaN' || ArrFinal[i][3] == '- None -') {
                        col5 = '9';
                    } else {
                        col5 = ArrFinal[i][3];
                    }

                    if (ArrFinal[i][4] == '' || ArrFinal[i][4] == null || ArrFinal[i][4] == 'NaN' || ArrFinal[i][4] == '- None -') {
                        col6 = '01';
                    } else {
                        col6 = ArrFinal[i][4];
                    }

                    col7 = ArrFinal[i][5].substr(0, 24);

                    col75 = ArrFinal[i][16].trim();

                    if (ArrFinal[i][6] == '' || ArrFinal[i][6] == null || ArrFinal[i][6] == 'NaN' || ArrFinal[i][6] == '- None -') {
                        col8 = '';
                    } else {
                        col8 = ArrFinal[i][6];
                    }

                    //col8 = ArrFinal[i][3];

                    col9 = '01/' + periodMonth + '/' + periodYear;

                    col10 = '00';

                    col11 = '000';

                    col12 = '0';

                    col13 = '99';

                    col14 = ValidarAcentos(ArrFinal[i][7]).substr(0, 80)

                    col15 = ArrFinal[i][8];

                    col16 = ArrFinal[i][9];

                    if (ArrFinal[i][10] == '' || ArrFinal[i][10] == null || ArrFinal[i][10] == 'NaN' || ArrFinal[i][10] == '.00' || ArrFinal[i][10] == 0) {
                        col17 = '0.00';
                    } else {
                        col17 = Number(ArrFinal[i][10]);
                    }

                    if (ArrFinal[i][11] == '' || ArrFinal[i][11] == null || ArrFinal[i][11] == 'NaN' || ArrFinal[i][11] == '.00' || ArrFinal[i][11] == 0) {
                        col18 = '0.00';
                    } else {
                        col18 = Number(ArrFinal[i][11]);
                    }

                    if (ArrFinal[i][12] == '' || ArrFinal[i][12] == null || ArrFinal[i][12] == 'NaN' || ArrFinal[i][12] == '.00' || ArrFinal[i][12] == 0) {
                        col19 = '0.00';
                    } else {
                        col19 = Number(ArrFinal[i][12]);
                    }

                    if (ArrFinal[i][13] == '' || ArrFinal[i][13] == null || ArrFinal[i][13] == 'NaN' || ArrFinal[i][13] == '.00' || ArrFinal[i][13] == 0) {
                        col20 = '0.00';
                    } else {
                        col20 = Number(ArrFinal[i][13]);
                    }

                    if (ArrFinal[i][14] == '' || ArrFinal[i][14] == null || ArrFinal[i][14] == 'NaN' || ArrFinal[i][14] == '.00' || ArrFinal[i][14] == 0) {
                        col21 = '0.00';
                    } else {
                        col21 = Number(ArrFinal[i][14]);
                    }

                    if (ArrFinal[i][15] == '' || ArrFinal[i][15] == null || ArrFinal[i][15] == 'NaN' || ArrFinal[i][15] == '.00' || ArrFinal[i][15] == 0) {
                        col22 = '0.00';
                    } else {
                        col22 = Number(ArrFinal[i][15]);
                    }

                    col23 = col17 - col20;
                    saldofinal = col23;

                    if (col23 == '' || col23 == null || col23 == 'NaN' || col23 == '.00') {
                        col23 = '0.00';
                    }

                    col24 = '0.00';

                    col25 = col19 - col22;
                    costofinal = col25;

                    if (col25 == '' || col25 == null || col25 == 'NaN' || col25 == '.00') {
                        col25 = '0.00';
                    }

                    col26 = '1';

                    if (col17 != 0) {
                        col18 = (parseFloat(col19) / parseFloat(col17)).toFixed(2);

                        if (col18 == '' || col18 == null || col18 == 'NaN' || col18 == '.00' || col18 == 0) {
                            col18 = '0.00';
                        }
                    }

                    log.debug('col21', col21);

                    if (col20 != 0) {
                        col21 = (parseFloat(col22) / parseFloat(col20)).toFixed(2);

                        if (col21 == '' || col21 == null || col21 == 'NaN' || col21 == '.00' || col21 == '0') {
                            col21 = '0.00';
                        }
                    }

                    if (col23 != 0) {
                        col24 = (parseFloat(col25) / parseFloat(col23)).toFixed(2);

                        if (col24 == '' || col24 == null || col24 == 'NaN' || col24 == '.00' || col24 == 0) {
                            col24 = '0.00';
                        }
                    }
                } else {
                    // Movimientos
                    col1 = lineaPeriodo;

                    col2 = ArrFinal[i][3] + ArrFinal[i][2];

                    col3 = 'M' + ArrFinal[i][3] + ArrFinal[i][2];
                    col3 = col3.substr(0, 10);

                    col4 = ArrFinal[i][4];

                    col5 = ArrFinal[i][5];

                    if (col5 == '' || col5 == null || col5 == 'NaN') {
                        col5 = '9';
                    }

                    col6 = ArrFinal[i][6];
                    if (col6 == '' || col6 == null || col6 == 'NaN') {
                        col6 = '01';
                    }

                    col7 = ArrFinal[i][7];
                    if (col7 != '' && col7 != null && col7 != 'NaN') {
                        col7 = col7.substr(0, 24);
                    }

                    col75 = ArrFinal[i][25].trim();

                    col8 = ArrFinal[i][8];

                    col9 = ArrFinal[i][9];

                    if ((ArrFinal[i][13] == '01') || (ArrFinal[i][13] == '02') || (ArrFinal[i][13] == '03') ||
                        (ArrFinal[i][13] == '04') || (ArrFinal[i][13] == '05') || (ArrFinal[i][13] == '06')) {
                        col10 = ArrFinal[i][10];
                    } else {
                        columna10 = '00';
                    }

                    col11 = RellenaTexto(ArrFinal[i][11], 4, 'N');
                    if ((col11 == '' || col11 == null || col11 == 'NaN') && ArrFinal[i][14] == '99') {
                        col11 = '0000';
                    }

                    col12 = ArrFinal[i][12]; // Número del documento
                    if (col12 == '' || col12 == null || col12 == 'NaN' || col12 == 0) {
                        col12 = '0';
                    }

                    col13 = ArrFinal[i][13]; // Tipo de operación 
                    if (col13 == '' || col13 == null || col13 == 'NaN' || col13 == 0) {
                        col13 = '0';
                    }

                    col14 = ValidarAcentos(ArrFinal[i][14]); //  Codigo de la unidad de medida 
                    if (col14 != '' && col14 != null && col14 != 'NaN' || col14 == 0) {
                        col14 = col14.substr(0, 80);
                    }

                    col15 = ArrFinal[i][15];

                    col16 = ArrFinal[i][16];

                    // Kardex - Ingresos
                    col17 = parseFloat(ArrFinal[i][17]).toFixed(2); // Cantidad de unidades fisicas del bien ingresado 
                    if (col17 == '' || col17 == null || col17 == 'NaN') {
                        col17 = '0.00';
                    }

                    col18 = parseFloat(ArrFinal[i][18]).toFixed(2); // Costo unitario del bien ingresado 
                    if (col18 == '' || col18 == null || col18 == 'NaN') {
                        col18 = '0.00';
                    }
                    col19 = parseFloat(ArrFinal[i][19]).toFixed(2); // Costo total del bien ingresado 
                    if (col19 == '' || col19 == null || col19 == 'NaN') {
                        col19 = '0.00';
                    }

                    // Kardex - Salidas
                    col20 = Math.abs(ArrFinal[i][20]); // Cantidad de unidades fisicas del bien retirado 
                    if (col20 == '' || col20 == null || col20 == 'NaN') {
                        col20 = '0.00';
                    }
                    col20 = parseFloat(col20).toFixed(2);

                    col21 = Math.abs(ArrFinal[i][21]); // Costo unitario del bien retirado 
                    if (col21 == '' || col21 == null || col21 == 'NaN' || col21 == '0') {
                        col21 = '0.00';
                    }
                    col21 = parseFloat(col21).toFixed(2);

                    col22 = Math.abs(ArrFinal[i][22]); // Costo total del bien retirado 	
                    if (col22 == '' || col22 == null || col22 == 'NaN') {
                        col22 = '0.00';
                    }
                    col22 = parseFloat(col22).toFixed(2);

                    // Kardex - Saldo Final
                    saldofinal = parseFloat(saldofinal) + (parseFloat(col17) - parseFloat(col20)); // Cantidad de unidades fisicas del saldo final

                    col23 = (parseFloat(saldofinal)).toFixed(2);
                    if (col23 == '' || col23 == null || col23 == 'NaN') {
                        col23 = '0.00';
                    }

                    col24 = (parseFloat(ArrFinal[i][18]) + parseFloat(ArrFinal[i][21])).toFixed(2); // Costo unitario del saldo final 
                    if (col24 == '' || col24 == null || col24 == 'NaN') {
                        col24 = '0.00';
                    }

                    costofinal = parseFloat(costofinal) + (parseFloat(col19) - parseFloat(col22)); // Costo total del saldo final

                    col25 = parseFloat(costofinal).toFixed(2);
                    if (col25 == '' || col25 == null || col25 == 'NaN') {
                        col25 = '0.00';
                    }

                    col26 = ArrFinal[i][23]; // Indica el estado de la operacion  

                    // Calculo del Costo Unitario
                    if (parseFloat(col17) != 0) {
                        col18 = (parseFloat(col19) / parseFloat(col17)).toFixed(2);
                        if (col18 == '' || col18 == null || col18 == 'NaN') {
                            col18 = '0.00';
                        }
                    }
                    if (parseFloat(col20) != 0) {
                        col21 = (parseFloat(col22) / parseFloat(col20)).toFixed(2);
                        if (col21 == '' || col21 == null || col21 == 'NaN') {
                            col21 = '0.00';
                        }
                    }
                    if (parseFloat(col23) != 0) {
                        col24 = (parseFloat(col25) / parseFloat(col23)).toFixed(2);
                        if (col24 == '' || col24 == null || col24 == 'NaN') {
                            col24 = '0.00';
                        }
                    }
                }

                if (es_13_1) {
                    strFinal += col1 + separador;
                    strFinal += col2 + separador;
                    strFinal += col3 + separador;
                    strFinal += col4 + separador;
                    strFinal += col5 + separador;
                    strFinal += col6 + separador;
                    strFinal += col7 + separador;
                    strFinal += col75 + separador;
                    strFinal += col8 + separador;
                    strFinal += col9 + separador;
                    strFinal += col10 + separador;
                    strFinal += col11 + separador;
                    strFinal += col12 + separador;
                    strFinal += col13 + separador;
                    strFinal += col14 + separador;
                    strFinal += col15 + separador;
                    strFinal += col16 + separador;
                    strFinal += Number(col17) + separador;
                    strFinal += Number(col18).toFixed(2) + separador;
                    strFinal += Number(col19).toFixed(2) + separador;
                    strFinal += Number(col20).toFixed(2) + separador;
                    strFinal += Number(col21).toFixed(2) + separador;
                    strFinal += Number(col22).toFixed(2) + separador;
                    strFinal += Number(col23).toFixed(2) + separador;
                    strFinal += Number(col24).toFixed(2) + separador;
                    strFinal += Number(col25).toFixed(2) + separador;
                    strFinal += col26 + separador;
                    strFinal += '\r\n'
                } else {
                    // TODO: cambiar
                    strFinal += col1 + separador;
                    strFinal += col2 + separador;
                    strFinal += col3 + separador;
                    strFinal += col4 + separador;
                    strFinal += col5 + separador;
                    strFinal += col6 + separador;
                    strFinal += col7 + separador;
                    strFinal += col75 + separador;
                    strFinal += col8 + separador;
                    strFinal += col9 + separador;
                    strFinal += col10 + separador;
                    strFinal += col11 + separador;
                    strFinal += col12 + separador;
                    strFinal += col13 + separador;
                    strFinal += col14 + separador;
                    strFinal += col15 + separador;
                    strFinal += col16 + separador;
                    strFinal += Number(col17) + separador;
                    strFinal += Number(col20).toFixed(2) + separador;
                    strFinal += col26 + separador;
                    strFinal += '\r\n'
                }

                log.debug('strFinal', strFinal);
            }

            return strFinal;
        }

        function JuntarArreglos(ArrSaldoInicial, ArrMovimientos) {
            try {
                var newArrSaldoInicial = [];

                log.debug('paramLastID', paramLastID);

                for (var i = 0; i < ArrSaldoInicial.length; i++) {
                    if (Number(ArrSaldoInicial[i][5]) <= Number(paramLastID)) {
                        newArrSaldoInicial.push(ArrSaldoInicial[i]);
                    }
                }

                ArrSaldoInicial = newArrSaldoInicial;

                //GuardarFileTemp(newArrSaldoInicial, 'newArrSaldoInicial.txt');

                var ArrReturn = [];

                for (var i = 0; i < ArrSaldoInicial.length; i++) {
                    ArrReturn.push(ArrSaldoInicial[i]);

                    for (var j = 0; j < ArrMovimientos.length; j++) {
                        if (ArrMovimientos[j][1] == ArrSaldoInicial[i][5]) {
                            ArrReturn.push(ArrMovimientos[j]);
                        }
                    }
                }

                var ArrIDsAgregados = [];

                for (var i = 0; i < ArrMovimientos.length; i++) {
                    for (var j = 0; j < ArrSaldoInicial.length; j++) {
                        if (ArrMovimientos[i][1] != ArrSaldoInicial[j][5]) {
                            if (j == ArrSaldoInicial.length - 1) {
                                if (ArrIDsAgregados.indexOf(ArrMovimientos[i][1]) == -1) {
                                    // TODO Agregar Línea de Saldo Inicial

                                    ArrIDsAgregados.push(ArrMovimientos[i][1]);
                                }
                                ArrReturn.push(ArrMovimientos[i]);
                            }
                        } else {
                            break;
                        }
                    }
                }

                return ArrReturn;
            } catch (err) {
                log.error('err', err);
            }
        }

        function CrearRecord() {
            var recordlog = record.create({
                type: LOGRECORD_ID
            });
            if (featuresubs) {
                recordlog.setValue('custrecord_ns_subsidiary_log', paramSubsidi);
            }
            recordlog.setValue('custrecord_ns_periodo_log', paramPeriodo);
            recordlog.setValue('custrecord_ns_status_log', "Procesando...");
            recordlog.setValue('custrecord_ns_report_log', "Procesando...");
            if (es_13_1) {
                recordlog.setValue('custrecord_ns_book_log', "Kardex de Inventario Electronico");
            } else {
                recordlog.setValue('custrecord_ns_book_log', "Kardex de Inventario Permanente Unidades Físicas");
            }
            id_log = recordlog.save();
        }

        function ObtenerParametrosYFeatures() {
            paramSubsidi = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_kardex'
            });

            paramPeriodo = scriptObj.getParameter({
                name: 'custscript_ns_period_kardex'
            });

            filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_format_kardex'
            });

            es_13_1 = scriptObj.getParameter({
                name: 'custscript_ns_es_13_1'
            });

            log.debug('es_13_1', es_13_1);

            if (filterFormat == 'CSV') {
                ExcelCrea = 'T';
            } else {
                ExcelCrea = 'F';
            }

            FolderId = scriptObj.getParameter({
                name: 'custscript_ns_filecabinet_id'
            });

            featuresubs = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });

            paramLastID = scriptObj.getParameter({
                name: 'custscript_ns_last_id_kardex'
            });

            if (paramLastID == null || paramLastID == '') {
                paramLastID = 0;
            }

            if (!featuresubs) {
                var company = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });

                var namecom = company.getValue('legalname');
                NroRuc = subsidiary.getValue('employerid');
                company = null;
                subsidi = namecom;
            } else {
                if (paramSubsidi != null && paramSubsidi != '') {
                    subsidiary = record.load({
                        type: record.Type.SUBSIDIARY,
                        id: paramSubsidi
                    });

                    subsidi = subsidiary.getValue('legalname');
                    NroRuc = subsidiary.getValue('federalidnumber');
                }
            }

            if (paramPeriodo != null && paramPeriodo != '') {
                var perLookup = search.lookupFields({
                    type: search.Type.ACCOUNTING_PERIOD,
                    id: paramPeriodo,
                    columns: ['periodname', 'startdate', 'enddate']
                });
                periodname = perLookup.periodname;

                periodstartdate = perLookup.startdate;

                periodstartdate = format.parse({
                    value: periodstartdate,
                    type: format.Type.DATE
                });

                periodstartdate = format.format({
                    value: periodstartdate,
                    type: format.Type.DATE
                });

                periodenddate = perLookup.enddate;

                periodenddate = format.parse({
                    value: periodenddate,
                    type: format.Type.DATE
                });

                periodYear = periodenddate.getFullYear();
                periodMonth = Number(periodenddate.getMonth()) + 1;

                periodenddate = format.format({
                    value: periodenddate,
                    type: format.Type.DATE
                });

                anioperiodoend = '2019';
                mesperiodo = Periodo(periodname, 1);
                TituloReporteXLS = 'Periodo: ' + periodstartdate + ' al ' + periodenddate;
            }
        }

        function obtieneResultadosIniciales() {
            var searchLoad = search.load({
                id: 'customsearch_ns_si_inventory_qty_2'
            });

            var filterOne = search.createFilter({
                name: 'startdate',
                join: 'accountingperiod',
                operator: search.Operator.BEFORE,
                values: periodstartdate
            });

            searchLoad.filters.push(filterOne);

            if (featuresubs) {
                var filterTwo = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: paramSubsidi
                });

                searchLoad.filters.push(filterTwo);
            }

            var filterThree = search.createFilter({
                name: 'formulanumeric',
                formula: '{item.internalid}',
                operator: search.Operator.GREATERTHAN,
                values: paramLastID
            });
            searchLoad.filters.push(filterThree);

            var initMinDoc = 0;
            var initMaxDoc = 1000;

            var resultSet = searchLoad.run();
            var busqStop = false;

            var ArrReturn = [];

            while (!busqStop) {
                var result = resultSet.getRange({
                    start: initMinDoc,
                    end: initMaxDoc
                });

                if (result != null && result != '') {
                    var intLength = result.length;

                    for (var i = 0; i < intLength; i++) {

                        var ArrTemp = [];

                        ArrTemp.push(result[i].getValue(searchLoad.columns[0]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[1]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[2]));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[3])));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[4]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[5]));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[6])));

                        var itemName = result[i].getValue(searchLoad.columns[7]);
                        itemName = itemName.replace(/\r\n/gi, ' ');
                        itemName = itemName.replace('|', ' ');
                        itemName = itemName.replace('°', ' ');
                        itemName = itemName.replace(/\r\n/g, ' ')

                        ArrTemp.push(ReemplazarCaracter(itemName));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[8]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[9]));
                        if (parseFloat(result[i].getValue(searchLoad.columns[10])) >= 0) {
                            ArrTemp.push(result[i].getValue(searchLoad.columns[10]));
                            ArrTemp.push(result[i].getValue(searchLoad.columns[11]));
                            ArrTemp.push(result[i].getValue(searchLoad.columns[12]));
                            ArrTemp.push("0.00");
                            ArrTemp.push("0.00");
                            ArrTemp.push("0.00");
                        } else {
                            ArrTemp.push("0.00");
                            ArrTemp.push("0.00");
                            ArrTemp.push("0.00");
                            ArrTemp.push(result[i].getValue(searchLoad.columns[10]));
                            ArrTemp.push(result[i].getValue(searchLoad.columns[11]));
                            ArrTemp.push(result[i].getValue(searchLoad.columns[12]));
                        }

                        ArrTemp.push(result[i].getValue(searchLoad.columns[13]));

                        ArrReturn.push(ArrTemp);
                    }

                    initMinDoc = initMaxDoc;
                    initMaxDoc += 1000;

                    if (intLength < 1000) {
                        busqStop = true;
                    }
                } else {
                    busqStop = true;
                }
            }

            /*var str = '';

            for(var i = 0; i < ArrReturn.length; i++){
                for(var j = 0; j < ArrReturn[i].length; j++){
                    str += ArrReturn[i][j] + '|';
                }
                str += '\r\n';
            }

            var FileFinal = file.create({
                name: 'SaldoInicial_' + paramLastID + '.txt',
                fileType: file.Type.PLAINTEXT,
                contents: str,
                encoding: file.Encoding.UTF8,
                folder: FolderId,
                isOnline: true
            });

            var Fileid = FileFinal.save();*/

            return ArrReturn;
        }

        function obtieneResultadosMovimientos() {
            var searchLoad = search.load({
                id: 'customsearch_ns_pe_inventory_movem_2_2'
            });

            var filterOne = search.createFilter({
                name: 'postingperiod',
                operator: search.Operator.ANYOF,
                values: paramPeriodo
            });
            searchLoad.filters.push(filterOne);

            if (featuresubs) {
                var filterTwo = search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: paramSubsidi
                });
                searchLoad.filters.push(filterTwo);
            }

            var filterThree = search.createFilter({
                name: 'formulanumeric',
                formula: '{item.internalid}',
                operator: search.Operator.GREATERTHAN,
                values: paramLastID
            });
            searchLoad.filters.push(filterThree);

            var initMinDoc = 0;
            var initMaxDoc = 1000;
            var resultSet = searchLoad.run();
            var busqStop = false;

            var cantidad = 0;

            var ArrReturn = [];

            while (!busqStop) {
                var result = resultSet.getRange({
                    start: initMinDoc,
                    end: initMaxDoc
                });
                if (result != null && result != '') {
                    var intLength = result.length;

                    if (intLength == 0) {
                        aunHayData = false;
                    }

                    for (var i = 0; i < intLength; i++) {
                        cantidad++;

                        var ArrTemp = [];

                        ArrTemp.push(result[i].getValue(searchLoad.columns[0]).substr(0, 20));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[1]).substr(0, 9));
                        ArrTemp.push(Periodo(result[i].getText(searchLoad.columns[3]), 2));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[4]));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[5])));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[6])));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[7])));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[8])).replace(/[/]/g, ''));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[9])));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[10]));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[11])));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[12])));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[13])).substring(0, 20).replace(/[/]/g, ''));
                        ArrTemp.push(ReemplazarCaracter(result[i].getValue(searchLoad.columns[14])));

                        var itemName1 = ReemplazarCaracter(result[i].getValue(searchLoad.columns[15]));
                        itemName1 = itemName1.replace(/[/]/g, ' ').replace(/-/g, ' ').replace('.', ' ');

                        ArrTemp.push(itemName1);
                        ArrTemp.push(result[i].getValue(searchLoad.columns[16]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[17]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[18]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[19]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[20]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[21]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[22]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[23]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[24]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[25]));
                        ArrTemp.push(result[i].getValue(searchLoad.columns[26]));
                        ArrTemp.push("1");

                        ArrReturn.push(ArrTemp);
                    }
                    // Quiebre de 1000 en 1000
                    initMinDoc = initMaxDoc;
                    initMaxDoc += 1000;

                    log.audit('cantidad', cantidad);

                    if (intLength < 1000 || initMinDoc == maxLinesSearch) {
                        busqStop = true;

                        if (intLength != 1000) {
                            aunHayData = false;
                        }
                    }
                } else {
                    busqStop = true;
                }
            }

            if (ArrReturn.length != 0) {
                if (ArrReturn[0][1] != ArrReturn[ArrReturn.length - 1][1]) {
                    var itemIDPivote = ArrReturn[ArrReturn.length - 1][1];

                    for (var i = ArrReturn.length - 1; i >= 0; i--) {
                        if (itemIDPivote != ArrReturn[i][1]) {
                            itemIDPivote = ArrReturn[i][1];
                            paramLastID = itemIDPivote;
                            break;
                        } else {
                            ArrReturn.splice(i, 1);
                        }
                    }
                } else {
                    paramLastID = ArrReturn[0][1];
                }
            }

            var str = '';

            for (var i = 0; i < ArrReturn.length; i++) {
                for (var j = 0; j < ArrReturn[i].length; j++) {
                    str += ArrReturn[i][j] + '|';
                }
                str += '\r\n';
            }

            var FileFinal = file.create({
                name: 'Movimientos_' + paramLastID + '.txt',
                fileType: file.Type.PLAINTEXT,
                contents: str,
                encoding: file.Encoding.UTF8,
                folder: FolderId,
                isOnline: true
            });

            var Fileid = FileFinal.save();

            return ArrReturn;
        }

        function Name_File(param_subsidi) {
            //log.error('NameFILE', param_subsidi);
            var temp_date = new Date();
            //var myTime = nlapiDateToString(temp_date, 'timeofday');
            var GMTtime = calcTime('-6');
            var DateTT = GMTtime.getTime();
            var DateHH = GMTtime.getHours();
            var DateMM = GMTtime.getMinutes();
            var DateSS = GMTtime.getSeconds();

            var NameTime = DateHH.toString() + DateMM.toString() + DateSS.toString();

            // Aï¿½o y Mes
            var fileano = periodenddate.substr((periodenddate.length - 4), periodenddate.length);
            var filemes = Periodo(periodname, 1);

            NameFile = 'LE' + NroRuc + fileano + filemes + '00' + '130100' + '00' + '1' + '1' + '11' + '_' + NameTime;
            //log.error('NAMEFILE FIN', NameFile);
            // Return File Name as a string
            return NameFile;
        }

        function Periodo(period_name, opc) {
            // Valida que el perido no este vacio
            if (period_name == '' || period_name == null) {
                return '';
            }
            var auxfech = '';
            var auxanio = '';
            var auxmess = '';

            auxanio = period_name.substring(4);
            switch (period_name.substring(0, 3)) {
                case 'Ene':
                    auxmess = '01';
                    break;
                case 'ene':
                    auxmess = '01';
                    break;
                case 'Jan':
                    auxmess = '01';
                    break;
                case 'jan':
                    auxmess = '01';
                    break;
                case 'Feb':
                    auxmess = '02';
                    break;
                case 'feb':
                    auxmess = '02';
                    break;
                case 'Mar':
                    auxmess = '03';
                    break;
                case 'mar':
                    auxmess = '03';
                    break;
                case 'Abr':
                    auxmess = '04';
                    break;
                case 'abr':
                    auxmess = '04';
                    break;
                case 'Apr':
                    auxmess = '04';
                    break;
                case 'apr':
                    auxmess = '04';
                    break;
                case 'May':
                    auxmess = '05';
                    break;
                case 'may':
                    auxmess = '05';
                    break;
                case 'Jun':
                    auxmess = '06';
                    break;
                case 'jun':
                    auxmess = '06';
                    break;
                case 'Jul':
                    auxmess = '07';
                    break;
                case 'jul':
                    auxmess = '07';
                    break;
                case 'Ago':
                    auxmess = '08';
                    break;
                case 'ago':
                    auxmess = '08';
                    break;
                case 'Aug':
                    auxmess = '08';
                    break;
                case 'aug':
                    auxmess = '08';
                    break;
                case 'Set':
                    auxmess = '09';
                    break;
                case 'set':
                    auxmess = '09';
                    break;
                case 'Sep':
                    auxmess = '09';
                    break;
                case 'sep':
                    auxmess = '09';
                    break;
                case 'Oct':
                    auxmess = '10';
                    break;
                case 'oct':
                    auxmess = '10';
                    break;
                case 'Nov':
                    auxmess = '11';
                    break;
                case 'nov':
                    auxmess = '11';
                    break;
                case 'Dic':
                    auxmess = '12';
                    break;
                case 'dic':
                    auxmess = '12';
                    break;
                case 'Dec':
                    auxmess = '12';
                    break;
                case 'dec':
                    auxmess = '12';
                    break;
                default:
                    auxmess = '00';
                    break;
            }
            switch (opc) {
                case 1:
                    auxfech = auxmess;
                    break;
                case 2:
                    auxfech = auxmess + auxanio;
                    break;
                default:
                    auxfech = auxanio + auxmess + '00';
                    break;
            }

            return auxfech;
        }

        function calcTime(offset) {
            d = new Date();
            utc = d.getTime() + (d.getTimezoneOffset() * 60000);
            nd = new Date(utc + (3600000 * offset));
            return nd;
        }

        function RellenaTexto(aux, TotalDigitos, TipoCaracter) {
            var Numero = aux.toString();
            var mon_len = parseInt(TotalDigitos) - Numero.length;

            if (mon_len < 0) {
                mon_len = mon_len * -1;
            }
            // Solo para el tipo caracter
            if (TipoCaracter == 'C') {
                mon_len = parseInt(mon_len) + 1;
            }

            if (Numero == null || Numero == '') {
                Numero = '';
            }

            var pd = '';
            if (TipoCaracter == 'N') {
                pd = repitechar(TotalDigitos, '0');
            } else {
                pd = repitechar(TotalDigitos, ' ');
            }
            if (TipoCaracter == 'N') {
                Numero = pd.substring(0, mon_len) + Numero;
                return Numero;
            } else {
                Numero = Numero + pd;
                return Numero.substring(0, parseInt(TotalDigitos));
            }
        }

        function repitechar(cantidad, carac) {
            var caracter = carac;
            var numero = parseInt(cantidad);
            var cadena = '';
            for (var r = 0; r < numero; r++) {
                cadena += caracter;
            }
            return cadena;
        }

        function ReemplazarCaracter(campo) {
            var _NewCampo = campo.replace(/&/g, 'y').replace(/º/g, ' ').replace(/%/g, '').replace(/'/g, ' ');
            _NewCampo = _NewCampo.replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u');
            _NewCampo = _NewCampo.replace(/Á/g, 'A').replace(/É/g, 'E').replace(/Í/g, 'I').replace(/Ó/g, 'O').replace(/Ú/g, 'U');
            _NewCampo = _NewCampo.replace(/[(]/g, ' ').replace(/[)]/g, ' ').replace(/[*]/g, '').replace(/[+]/g, '');
            _NewCampo = _NewCampo.replace(/ª/gi, ' ').replace(/,/gi, ' ').replace(/:/gi, ' ').replace(/¨/gi, ' ');
            _NewCampo = _NewCampo.replace(/Ñ/g, 'N').replace(/ñ/g, 'n').replace(/N°/g, 'N');
            _NewCampo = _NewCampo.replace('- None -', '').replace(/\r\n/g, ' ').replace(/ï¿½/g, '').replace(/¨ª/g, ' ');
            return _NewCampo;
        }

        function ValidarAcentos(s) {
            var AccChars = "ŠŽšžŸÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïðñòóôõöùúûüýÿ°–—ªº·";
            var RegChars = "SZszYAAAAAACEEEEIIIIDNOOOOOUUUUYaaaaaaceeeeiiiidnooooouuuuyyo--ao.";

            s = s.toString();
            for (var c = 0; c < s.length; c++) {
                for (var special = 0; special < AccChars.length; special++) {
                    if (s.charAt(c) == AccChars.charAt(special)) {
                        s = s.substring(0, c) + RegChars.charAt(special) + s.substring(c + 1, s.length);
                    }
                }
            }
            return s;
        }
        return {
            execute: execute
        };
    });