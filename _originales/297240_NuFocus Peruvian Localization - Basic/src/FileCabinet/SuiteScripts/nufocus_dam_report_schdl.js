/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 * @NModuleScope Public
 */
define(["N/record", "N/runtime", "N/file", "N/email", "N/encode", "N/search",
    "N/format", "N/log", "N/config", "N/task", 'N/url'
],

    function (recordModulo, runtime, fileModulo, email, encode, search, format, log,
        config, task, urlModule) {

        var objContext = runtime.getCurrentScript();

        var paramSubsidiary;
        var paramPeriod;

        var featureSubsidiary;

        var Arr_0 = [];
        var Arr_1 = [];
        var Arr_2 = [];
        var Arr_3 = [];
        var Arr_4 = [];

        var LogId;
        var LOGRECORD_ID = 'customrecord_ns_custrec_gen_logs';

        function execute(context) {
            try {
                log.debug('inicio ejecución', 'inicio ejecución');
                GetParamsAndFeatures();

                LogId = CrearLog();

                Arr_0 = GetRecordsFromSearch('customsearch_ns_dw_decla_expor');
                log.debug('Arr_0', Arr_0);
                Arr_1 = GetRecordsFromSearch('customsearch_ns_dw_doc_prod');
                log.debug('Arr_1', Arr_1);
                Arr_2 = GetRecordsFromSearch('customsearch_ns_dw_mod_ins_deduc');
                log.debug('Arr_2', Arr_2);
                Arr_3 = GetRecordsFromSearch('customsearch_ns_dw_lc_asoc_imp_2');
                log.debug('Arr_3', Arr_3);
                Arr_4 = GetRecordsFromSearch('customsearch_ns_dw_lc_asoc_imp');
                log.debug('Arr_4', Arr_4);

                var FinalString = MergeArrays();

                SaveFile(FinalString);

                log.debug('fin ejecución', 'fin ejecución');
            } catch (err) {
                log.error('execute err', err)
            }
        }

        function SaveFile(FinalString) {
            var fileName = GetFileName();

            DeletePreviewFolder(fileName);

            var newFolderRcd = recordModulo.create({
                type: recordModulo.Type.FOLDER,
                isDynamic: true
            });

            newFolderRcd.setValue('parent', -15);
            newFolderRcd.setValue('name', fileName);

            var folderID = newFolderRcd.save();

            var objFile = fileModulo.create({
                name: fileName + '.txt',
                fileType: fileModulo.Type.PLAINTEXT,
                contents: FinalString,
                folder: folderID,
                encoding: fileModulo.Encoding.UTF8
            });

            var fileId = objFile.save();

            UpdateLog(fileName + '.zip', folderID);
        }

        function DeletePreviewFolder(fileName) {
            var folderSearchObj = search.create({
                type: "folder",
                filters: [
                    ["name", "is", fileName]
                ],
                columns: [
                    search.createColumn({
                        name: "internalid",
                        join: "file",
                        label: "File Internal ID"
                    }),
                    search.createColumn({
                        name: "internalid",
                        label: "Folder Internal ID"
                    })
                ]
            });

            var resultSet = folderSearchObj.run();

            var result = resultSet.getRange({
                start: 0,
                end: 1000
            });

            if (result.length != 0) {
                var folderId;

                for (var i = 0; i < result.length; i++) {
                    var columns = folderSearchObj.columns;

                    var fileIdToDelete = result[i].getValue(columns[0]);

                    folderId = result[i].getValue(columns[1]);

                    fileModulo.delete({
                        id: fileIdToDelete
                    });
                }

                recordModulo.delete({
                    type: 'folder',
                    id: folderId
                });
            }
        }

        function GetFileName() {
            //RUCMMAAAA0
            var ruc = '';

            if (featureSubsidiary) {
                var subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: paramSubsidiary,
                    columns: ['taxidnum']
                });

                ruc = subLookup.taxidnum;
            } else {
                ruc = '';
            }

            var periodString = retornaPeriodoString(paramPeriod);

            return '' + ruc + periodString + '_1';
        }

        function retornaPeriodoString(periodID) {
            var periodLookUp = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: Number(periodID),
                columns: ['enddate']
            });

            var endDateObj = format.parse({
                type: format.Type.DATE,
                value: periodLookUp.enddate
            });

            var year = endDateObj.getFullYear();

            var month = Number(endDateObj.getMonth()) + 1;

            if (('' + month).length == 1) {
                month = '0' + month;
            }

            return '' + month + year;
        }

        function UpdateLog(fileName, folderID) {

            var host = urlModule.resolveDomain({
                hostType: urlModule.HostType.APPLICATION,
                accountId: runtime.accountId
            });

            var url = 'https://' + host + '/core/media/downloadfolder.nl?id=' + folderID + '&_xt=&_xd=T';

            var recordLog = recordModulo.load({
                type: 'customrecord_ns_custrec_gen_logs',
                id: LogId
            });

            recordLog.setValue({
                fieldId: 'custrecord_ns_report_log',
                value: '' + fileName
            });

            recordLog.setValue({
                fieldId: 'custrecord_ns_file_cabinet_log',
                value: url
            });

            recordLog.setValue({
                fieldId: 'custrecord_ns_status_log',
                value: 'Generated'
            });

            recordLog.save();
        }

        function CrearLog() {
            var recordlog = recordModulo.create({
                type: LOGRECORD_ID
            });

            if (featureSubsidiary) {
                recordlog.setValue('custrecord_ns_subsidiary_log', paramSubsidiary);
            }

            recordlog.setValue('custrecord_ns_periodo_log', paramPeriod);
            recordlog.setValue('custrecord_ns_status_log', "Procesando...");
            recordlog.setValue('custrecord_ns_report_log', "Procesando...");
            recordlog.setValue('custrecord_ns_book_log', "Drawback Report");

            id_log = recordlog.save();

            return id_log;
        }

        function MergeArrays() {
            var StringReturn = '';

            for (var i = 0; i < Arr_0.length; i++) {
                var recordPivote = Arr_0[i][0];

                StringReturn += Arr_0[i][1] + '|';
                StringReturn += Arr_0[i][2] + '|';
                StringReturn += Arr_0[i][3] + '|';
                StringReturn += Arr_0[i][4] + '|';
                StringReturn += Arr_0[i][5] + '|';
                StringReturn += Arr_0[i][6] + '|';
                StringReturn += Number(Arr_0[i][7]).toFixed(3) + '|';
                StringReturn += Arr_0[i][8] + '\r\n';

                for (var j = 0; j < Arr_1.length; j++) {
                    if (Arr_1[j][0] == recordPivote) {
                        StringReturn += Arr_1[j][1] + '|';
                        StringReturn += Arr_1[j][11] + '|';
                        StringReturn += Arr_1[j][2] + '|';
                        StringReturn += Arr_1[j][3] + '|';
                        StringReturn += Arr_1[j][4] + '|';
                        StringReturn += Arr_1[j][5] + '|';
                        StringReturn += Arr_1[j][6] + '|';
                        StringReturn += Number(Arr_1[j][7]).toFixed(8) + '|';
                        StringReturn += Number(Arr_1[j][8]).toFixed(8) + '|';
                        StringReturn += Arr_1[j][9] + '|';
                        StringReturn += Arr_1[j][10] + '\r\n';
                    }
                }

                for (var j = 0; j < Arr_2.length; j++) {
                    if (Arr_2[j][0] == recordPivote) {
                        if (Arr_2[j][2] == 1) {
                            StringReturn += Arr_2[j][1] + '|';
                            StringReturn += Arr_2[j][2] + '|';
                            StringReturn += '|';
                            StringReturn += '|';
                            StringReturn += '|';
                            StringReturn += '|';
                            StringReturn += '|';
                            StringReturn += '|';
                            StringReturn += Number(Arr_2[j][9]).toFixed(8) + '|';
                            StringReturn += '|';
                            StringReturn += '|';
                            StringReturn += Number(Arr_2[j][12]).toFixed(8) + '|';
                            StringReturn += Number(Arr_2[j][13]).toFixed(8) + '|';
                            StringReturn += '|';
                            StringReturn += Arr_2[j][15] + '|';
                            StringReturn += Arr_2[j][16] + '|';
                            StringReturn += Arr_2[j][17] + '|';
                            StringReturn += Arr_2[j][18] + '|';
                            StringReturn += Arr_2[j][19] + '\r\n';
                        } else if (Arr_2[j][2] == 2 || Arr_2[j][2] == 3) {
                            StringReturn += Arr_2[j][1] + '|';
                            StringReturn += Arr_2[j][2] + '|';
                            StringReturn += Arr_2[j][3] + '|';
                            StringReturn += Arr_2[j][4] + '|';
                            StringReturn += Arr_2[j][5] + '|';
                            StringReturn += Arr_2[j][6] + '|';
                            StringReturn += Arr_2[j][7] + '|';
                            StringReturn += Number(Arr_2[j][8]).toFixed(8) + '|';
                            StringReturn += Number(Arr_2[j][9]).toFixed(8) + '|';
                            StringReturn += Arr_2[j][10] + '|';
                            StringReturn += Arr_2[j][11] + '|';
                            StringReturn += Number(Arr_2[j][12]).toFixed(8) + '|';
                            StringReturn += Number(Arr_2[j][13]).toFixed(8) + '|';
                            StringReturn += '|';
                            StringReturn += Arr_2[j][15] + '|';
                            StringReturn += Arr_2[j][16] + '|';
                            StringReturn += Arr_2[j][17] + '|';
                            StringReturn += Arr_2[j][18] + '|';
                            StringReturn += Arr_2[j][19] + '\r\n';
                        } else {
                            StringReturn += Arr_2[j][1] + '|';
                            StringReturn += Arr_2[j][2] + '|';
                            StringReturn += Arr_2[j][3] + '|';
                            StringReturn += Arr_2[j][4] + '|';
                            StringReturn += Arr_2[j][5] + '|';
                            StringReturn += Arr_2[j][6] + '|';
                            StringReturn += Arr_2[j][7] + '|';
                            StringReturn += Number(Arr_2[j][8]).toFixed(8) + '|';
                            StringReturn += Number(Arr_2[j][9]).toFixed(8) + '|';
                            StringReturn += Arr_2[j][10] + '|';
                            StringReturn += Arr_2[j][11] + '|';
                            StringReturn += '|';
                            StringReturn += '|';
                            StringReturn += Number(Arr_2[j][14]).toFixed(3) + '|';
                            StringReturn += '|';
                            StringReturn += '|';
                            StringReturn += '|';
                            StringReturn += '|';
                            StringReturn += '\r\n';
                        }
                    }
                }

                for (var j = 0; j < Arr_3.length; j++) {
                    if (Arr_3[j][0] == recordPivote) {
                        StringReturn += Arr_3[j][1] + '|';
                        StringReturn += Arr_3[j][2] + '|';
                        StringReturn += Arr_3[j][3] + '|';
                        StringReturn += Arr_3[j][4] + '|';
                        StringReturn += Arr_3[j][5] + '|';
                        StringReturn += Arr_3[j][6] + '|';
                        StringReturn += Arr_3[j][7] + '\r\n';
                    }
                }

                for (var j = 0; j < Arr_4.length; j++) {
                    if (Arr_4[j][0] == recordPivote) {
                        StringReturn += Arr_4[j][1] + '|';
                        StringReturn += Arr_4[j][2] + '|';
                        StringReturn += Arr_4[j][3] + '|';
                        StringReturn += Arr_4[j][4] + '|';
                        StringReturn += Arr_4[j][5] + '|';
                        StringReturn += Arr_4[j][6] + '|';
                        StringReturn += Arr_4[j][7] + '|';
                        StringReturn += Arr_4[j][8] + '|';
                        StringReturn += Arr_4[j][9] + '|';
                        StringReturn += Arr_4[j][10] + '\r\n';
                    }
                }

                //StringReturn += '\n';
            }

            return StringReturn;
        }

        function GetRecordsFromSearch(searchID) {
            var min = 0;
            var max = 1000;
            var stop = false;

            var searchLoad = search.load({
                id: searchID
            });

            var filterOne = search.createFilter({
                name: 'custrecord_ns_dw_sub',
                operator: search.Operator.ANYOF,
                values: paramSubsidiary
            });

            searchLoad.filters.push(filterOne);

            var filterTwo = search.createFilter({
                name: 'custrecord_ns_dw__period',
                operator: search.Operator.ANYOF,
                values: paramPeriod
            });

            searchLoad.filters.push(filterTwo);

            var resultSet = searchLoad.run();

            var ArrReturn = [];

            while (!stop) {
                var objResult = resultSet.getRange({
                    start: min,
                    end: max
                });

                if (objResult != null && objResult != '') {
                    var intLength = objResult.length;

                    if (intLength != 1000) {
                        stop = true;
                    }

                    for (var i = 0; i < intLength; i++) {
                        var columns = searchLoad.columns;

                        var ArrTemp = [];

                        var flagContent = false;

                        for (var col = 0; col < columns.length; col++) {
                            if (col > 1) {
                                if (objResult[i].getValue(columns[col]) != '- None -' && objResult[i].getValue(columns[col]) != '') {
                                    flagContent = true;
                                }
                            }

                            if (objResult[i].getValue(columns[col]) == '- None -' || objResult[i].getValue(columns[col]) == '-') {
                                ArrTemp.push('');
                            } else {
                                ArrTemp.push(objResult[i].getValue(columns[col]));
                            }
                        }

                        if (flagContent) {
                            ArrReturn.push(ArrTemp);
                        }
                    }
                } else {
                    stop = true;
                }
            }

            return ArrReturn;
        }

        function GetParamsAndFeatures() {
            // Params
            paramSubsidiary = objContext.getParameter({
                name: 'custscript_dam_subsidiary'
            });

            paramPeriod = objContext.getParameter({
                name: 'custscript_dam_period'
            });

            // Features
            featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
        }

        return {
            execute: execute
        };

    });