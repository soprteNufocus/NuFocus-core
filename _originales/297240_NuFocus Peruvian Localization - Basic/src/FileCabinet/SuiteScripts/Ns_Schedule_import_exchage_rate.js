/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 */
define(["N/runtime", "N/task", "N/log", "N/config", "N/search", "./NS.Automatizacion.Entidades/api/NS_Library_Main.Api.js", "N/email"],

    function (runtime, task, log, config, search, MigoApi, email) {
        function execute(context) {
            var scriptObj, fecha, apiValues, configCompany, tc_sunat, idParam, searchList, searchresult, objResult, soles, usd, configPreference, formatDatePref
            scriptObj = runtime.getCurrentScript();
            fecha = new Date();
            configCompany = config.load({
                type: config.Type.COMPANY_INFORMATION
            });
            var tc_portal = configCompany.getValue('custrecord_ns_update_tc_pe_portal');

            configPreference = config.load({
                type: config.Type.COMPANY_PREFERENCES
            });

            formatDatePref = configPreference.getValue('DATEFORMAT');

            log.debug('Portal selected ui', tc_portal);

            if (tc_portal) {

                var MigoApiServices = MigoApi.open('v2');

                if (MigoApiServices) {

                    if (tc_portal == 1) {
                        apiValues = MigoApiServices.tipoCambioSunat();
                    } else if (tc_portal == 2) {
                        apiValues = MigoApiServices.tipoCambioSbs();
                    }

                    log.debug('TC ' + tc_portal, apiValues);

                    idParam = scriptObj.getParameter({ name: 'custscript_ns_config_tc' });
                    
                    log.debug('id Param',idParam)
                    
                    searchList = search.create({
                        type: search.Type.CURRENCY,
                        columns: ['internalid', 'symbol'],
                        filters: [["symbol", "is", "PEN"], "OR", ["symbol", "is", "USD"]]
                    });
                    searchresult = searchList.run();
                    objResult = searchresult.getRange(0, 1000);
                    for (var i = 0; i < objResult.length; i++) {
                        if (objResult[i].getValue('symbol') == 'PEN') {
                            soles = objResult[i].id
                        } else if (objResult[i].getValue('symbol') == 'USD') {
                            usd = objResult[i].id
                        }
                    }
                    try {
                        var SubsidiaryUSD = search.create({
                            type: 'subsidiary',
                            columns: ['currency'],
                            filters: ['currency', 'is', usd]
                        });
                        var searchSubsi = SubsidiaryUSD.run().getRange(0, 1);
                        var TC = 1;

                        if (tc_portal) {
                            if (idParam == 1) {
                                scheduleCSVCurrencyUpdate([soles, usd, formatDate(fecha, formatDatePref), apiValues.precio_compra])
                                sendEmail(idParam, apiValues.precio_compra, formatDatePref);
                                TC = 1 / apiValues.precio_compra
                                if (searchSubsi.length != 0) {
                                    scheduleCSVCurrencyUpdate([usd, soles, formatDate(fecha, formatDatePref), TC])
                                }
                            } else if (idParam == 2) {
                                scheduleCSVCurrencyUpdate([soles, usd, formatDate(fecha, formatDatePref), apiValues.precio_venta])
                                sendEmail(idParam, apiValues.precio_venta, formatDatePref)
                                TC = 1 / apiValues.precio_venta
                                if (searchSubsi.length != 0) {
                                    scheduleCSVCurrencyUpdate([usd, soles, formatDate(fecha, formatDatePref), TC])
                                }
                            } else {
                                log.error('No esta configurado el tipo de cambio en el General Preferences');
                            }
                        } else {
                            log.error('No esta Activa la actualizacion de tipo de cambio en el Company Information');
                        }
                    } catch (e) {
                        log.error('NS - Error ', e);
                    }
                } else {
                    log.error('Error en el token, No esta configurada la tabla de MigoApi')
                }
            } else {
                log.error('No esta Activa la actualizacion de tipo de cambio en el Company Information');
            }
        }

        function sendEmail(tc, valor, formato) {
            var employee = search.create({
                type: 'employee',
                columns: ['internalid', 'firstname'],
                filters: ["internalid", "is", -5]
            });
            var searchresult = employee.run();
            var results = searchresult.getRange(0, 1000);
            var autorId = results[0].getValue('internalid');
            var autorName = results[0].getValue('firstname');
            var configCompany = config.load({
                type: config.Type.COMPANY_INFORMATION
            });
            var emailCompany = configCompany.getValue('email');
            var legalName = configCompany.getValue('legalname');
            var fecha = new Date();
            var subject = legalName + ' - Tipo de cambio en la tabla estandar de NetSuite ' + formatDate(fecha, formato) + ' registrado';
            if (tc == 1) {
                email.send({
                    author: autorId,
                    recipients: emailCompany,
                    subject: subject,
                    body: '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                        '<tr>' +
                        '<td width="100%" colspan="2"><img style="display: block;" src="https://5091977.app.netsuite.com/core/media/media.nl?id=231518&c=5091977&h=Ccl1Rv18g-nEEiuUJg5n_5ojB32goPxeA2sCD8mULhiZHsS3&fcts=20221109094020" width="645" alt="main banner"/></td>' +
                        '</tr>' +
                        '</table>' +
                        '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                        '<p>Hola ' + autorName + ',</p>' +
                        '<p>Se ha registrado el tipo de cambio del dia ' + formatDate(fecha, formato) + ' correctamente en la tabla estandar de NetSuite. </p>' +
                        '<p>TC configurado Compra: <strong>' + valor + '. </strong></p>' +
                        '<p>Si tienes algun inconveniente no dudes en comunicarte con nosotros a: soporte@nufocus.la </p>' +
                        '<p>Saludos,</p>' +
                        '<p>Equipo Nufocus</p>' +
                        '</table>' +
                        '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                        '<tr>' +
                        '<td width="100%" colspan="2"><img style="display: block;" src="https://5091977.app.netsuite.com/core/media/media.nl?id=231512&c=5091977&h=bo8MeL1oJoSNAHjzNCLwRTf5Za5WnMry0gN5rbqpr69HgR5A&fcts=20221107085854" width="645" alt="main banner"/></td>' +
                        '</tr>' +
                        '</table>'
                });
            } else if (tc == 2) {
                email.send({
                    author: autorId,
                    recipients: emailCompany,
                    subject: subject,
                    body: '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                        '<tr>' +
                        '<td width="100%" colspan="2"><img style="display: block;" src="https://5091977.app.netsuite.com/core/media/media.nl?id=231518&c=5091977&h=Ccl1Rv18g-nEEiuUJg5n_5ojB32goPxeA2sCD8mULhiZHsS3&fcts=20221109094020" width="645" alt="main banner"/></td>' +
                        '</tr>' +
                        '</table>' +
                        '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                        '<p>Hola ' + autorName + ',</p>' +
                        '<p>Se ha registrado el tipo de cambio del dia ' + formatDate(fecha, formato) + ' correctamente en la tabla estandar de NetSuite. </p>' +
                        '<p>TC configurado Venta: <strong>' + valor + '. </strong></p>' +
                        '<p>Si tienes algun inconveniente no dudes en comunicarte con nosotros a: soporte@nufocus.la </p>' +
                        '<p>Saludos,</p>' +
                        '<p>Equipo Nufocus</p>' +
                        '</table>' +
                        '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                        '<tr>' +
                        '<td width="100%" colspan="2"><img style="display: block;" src="https://5091977.app.netsuite.com/core/media/media.nl?id=231512&c=5091977&h=bo8MeL1oJoSNAHjzNCLwRTf5Za5WnMry0gN5rbqpr69HgR5A&fcts=20221107085854" width="645" alt="main banner"/></td>' +
                        '</tr>' +
                        '</table>'
                });
            }


        }

        function scheduleCSVCurrencyUpdate(csvLine) {

            //csvLine represents a line of comma separated values of price information

            var mappingFileId = "custimport_114_5091977_869"; // this references a saved CSV import map with header info below

            // add a header to the import
            var primaryFileAsString = "Base Currency, Currency, Effective Date, Exchange Rate\n" + csvLine;

            log.debug('scheduleCSVCurrencyUpdate', csvLine);

            // create the CSV import job with a description that leverages the date
            var job = task.create({
                taskType: task.TaskType.CSV_IMPORT
            });
            job.mappingId = mappingFileId;
            job.importFile = primaryFileAsString;
            job.name = "MY_CURRENCY_UPDATE: " + new Date();

            job.submit();
            log.debug('scheduleCSVCurrencyUpdate', 'Job submited!');
        }

        function formatDate(MyDate, formato) {
            var separador
            if (formato[0] == 'D' || formato[0] == 'M') {
                if (formato[1] == 'D' || formato[1] == 'M') {
                    separador = formato[2]
                } else {
                    separador = formato[1]
                }

                if (formato[0] == 'D') {
                    MyDateString = ('0' + MyDate.getDate()).slice(-2) + separador
                        + ('0' + (MyDate.getMonth() + 1)).slice(-2) + separador
                        + MyDate.getFullYear();
                } else {
                    MyDateString = ('0' + (MyDate.getMonth() + 1)).slice(-2) + separador
                        + ('0' + MyDate.getDate()).slice(-2) + separador
                        + MyDate.getFullYear();
                }
                //log.debug('separador',separador)
            } else if (formato[0] == 'Y') {
                separador = formato[4]
                MyDateString = MyDate.getFullYear() + separador
                    + ('0' + (MyDate.getMonth() + 1)).slice(-2) + separador
                    + ('0' + MyDate.getDate()).slice(-2);
            }
            //log.debug('MyDateString',MyDateString)
            /*MyDateString = ('0' + MyDate.getDate()).slice(-2) + '/'
                + ('0' + (MyDate.getMonth()+1)).slice(-2) + '/'
                + MyDate.getFullYear();*/
            return MyDateString
        }

        return {
            execute: execute
        }

    });
