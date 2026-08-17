/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 *@NModuleScope Public
 */
define(['N/search', 'N/log', 'N/record', 'N/email', 'N/runtime', 'N/config', './NS.Automatizacion.Entidades/api/NS_Library_Main.Api.js'],
    function (search, log, record, email, runtime, config, MigoApi) {
        function execute() {
            try {
                var apiValues, objResult, searchresult, accountingbookSearch, tc_compra, tc_venta

                var configCompany = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });
                var tc_portal = configCompany.getValue('custrecord_ns_update_tc_pe_portal');

                if (!tc_portal) {
                    log.error('Permisos de Tipo de Cambio', 'No se selecciono ningun portal bancario');
                    return;
                }

                var fecha = new Date();
                accountingbookSearch = search.create({
                    type: 'customrecord_ns_tipo_cambio',
                    //columns: ['internalid','custrecord_ns_tc_fecha'],
                    columns: ['internalid', 'custrecord_ns_tc_fecha', 'custrecord_ns_tc_venta', 'custrecord_ns_tc_compra'],
                    filters: ["formulatext: TO_CHAR({custrecord_ns_tc_fecha},'DD/MM/YYYY')", "is", formatDate(fecha)]
                });
                searchresult = accountingbookSearch.run();
                objResult = searchresult.getRange(0, 1);

                MigoApiServices = MigoApi.open('v2');

                if (tc_portal == 1) {
                    apiValues = MigoApiServices.tipoCambioSunat();
                } else if (tc_portal == 2) {
                    apiValues = MigoApiServices.tipoCambioSbs();
                }

                if (objResult != '' && objResult != null && objResult.length > 0) {
                    var if1 = false, if2 = false
                    var recordModulo = record.load({
                        type: 'customrecord_ns_tipo_cambio',
                        id: objResult[0].id
                    });
                    tc_compra = objResult[0].getValue('custrecord_ns_tc_compra');
                    tc_venta = objResult[0].getValue('custrecord_ns_tc_venta');

                    if (tc_compra == 1 || tc_compra == 0 || tc_compra == '') {
                        recordModulo.setValue({
                            fieldId: 'custrecord_ns_tc_compra',
                            value: apiValues.precio_compra
                        });
                        if1 = true;
                    }
                    if (tc_venta == 1 || tc_venta == 0 || tc_venta == '') {
                        recordModulo.setValue({
                            fieldId: 'custrecord_ns_tc_venta',
                            value: apiValues.precio_venta
                        });
                        if2 = true;
                    }
                    recordModulo.save();
                    if (if1 || if2) { sendEmail('', apiValues.precio_compra, apiValues.precio_venta); }
                } else {
                    var recordModulo = record.create({
                        type: 'customrecord_ns_tipo_cambio'
                    });

                    recordModulo.setValue({
                        fieldId: 'custrecord_ns_tc_fecha',
                        value: fecha
                    });
                    recordModulo.setValue({
                        fieldId: 'custrecord_ns_tc_compra',
                        value: apiValues.precio_compra
                    });
                    recordModulo.setValue({
                        fieldId: 'custrecord_ns_tc_venta',
                        value: apiValues.precio_venta
                    });
                    recordModulo.save();
                    sendEmail('registrado', apiValues.precio_compra, apiValues.precio_venta);
                }
            } catch (e) {
                log.error('NS - Error ', e);
            }
        }

        function formatDate(MyDate) {
            MyDateString = ('0' + MyDate.getDate()).slice(-2) + '/'
                + ('0' + (MyDate.getMonth() + 1)).slice(-2) + '/'
                + MyDate.getFullYear();
            return MyDateString
        }


        function sendEmail(correo, tc_compra, tc_venta) {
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
            if (correo == 'registrado') {
                var subject = legalName + ' - Tipo de cambio ' + formatDate(fecha) + ' registrado';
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
                        '<p>Se ha registrado el tipo de cambio del dia ' + formatDate(fecha) + ' correctamente en la localizacion. </p>' +
                        '<p>TC de Compra es: <strong>' + tc_compra + '. </strong></p>' +
                        '<p>TC de Venta es: <strong>' + tc_venta + '. </strong></p>' +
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
            } else {
                var subject = legalName + ' - Tipo de cambio ' + formatDate(fecha) + ' actualizado';
                email.send({
                    author: autorId,
                    recipients: emailCompany,
                    subject: subject,
                    body: '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                        '<tr>' +
                        '<td width="100%" colspan="2"><img style="display: block;" ' + 'src="https://5091977.app.netsuite.com/core/media/media.nl?id=231518&c=5091977&h=Ccl1Rv18g-nEEiuUJg5n_5ojB32goPxeA2sCD8mULhiZHsS3&fcts=20221109094020" width="645" alt="main banner"/></td>' +
                        '</tr>' +
                        '</table>' +
                        '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                        '<p>Hola ' + autorName + ',</p>' +
                        '<p>Se ha actualizado el tipo de cambio del dia ' + formatDate(fecha) + ' correctamente en la localizacion. </p>' +
                        '<p>TC de Compra es: <strong>' + tc_compra + '. </strong></p>' +
                        '<p>TC de Venta es: <strong>' + tc_venta + '. </strong></p>' +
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

        return {
            execute: execute
        };
    });
