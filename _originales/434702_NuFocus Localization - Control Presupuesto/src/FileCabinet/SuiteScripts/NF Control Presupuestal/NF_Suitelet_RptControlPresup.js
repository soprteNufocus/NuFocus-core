/**
 *@NApiVersion 2.x
 *@NScriptType Suitelet
 */

define(['N/ui/serverWidget', 'N/runtime', 'N/search', 'N/redirect', 'N/record', 'N/task', 'N/file', 'N/encode', 'N/url', 'N/format'],
    function (ui, runtime, search, redirect, record, task, file, encode, url, format) {

        function onRequest(context) {

            try {

                if (context.request.method === 'GET') {

                    // Obtencion de Parametros
                    var filterPptoVigente = context.request.parameters.custscript_nf_rpt_ppto_vigente;
                    var filterPresupuesto = context.request.parameters.custscript_nf_rpt_presupuesto;
                    var filterSubsidiaria = context.request.parameters.custscript_nf_rpt_subsidiaria;
                    var filterPeriodo = context.request.parameters.custscript_nf_rpt_periodo;
                    var filterDepartamento = context.request.parameters.custscript_nf_rpt_departamento;
                    var filterClase = context.request.parameters.custscript_nf_rpt_clase;
                    var filterLocation = context.request.parameters.custscript_nf_rpt_ubicacion;
                    var filterCuenta = context.request.parameters.custscript_nf_rpt_cuenta_contable;
                    var estado = context.request.parameters.custscript_nf_rpt_estado;

                    var scriptObj = runtime.getCurrentScript();
                    var userObj = runtime.getCurrentUser();
                    var language = userObj.getPreference({
                        name: "LANGUAGE"
                    });
                    var language = language.substring(0, 2);

                    var cuerpoExcel = '';
                    var fechaGeneracion = '';
                    var blnProcesando = false;
                    var blnTxtProcesando = 'Procesando...';

                    var form = ui.createForm({
                        title: 'NuFocus - Reporte Control Presupuestal'
                    });

                    var groupEntity = form.addFieldGroup({
                        id: 'group_filters',
                        label: "Filtros"
                    });

                    var field_pptoVig = form.addField({
                        id: 'custpage_ppto_vig',
                        type: ui.FieldType.CHECKBOX,
                        label: "Presupuesto Vigente",
                        container: 'group_filters'
                    });

                    var field_presupuesto = form.addField({
                        id: 'custpage_presupuesto',
                        type: ui.FieldType.SELECT,
                        label: "Presupuesto",
                        container: 'group_filters'
                    });
                    field_presupuesto.addSelectOption({
                        value: -1,
                        text: "- Seleccione -"
                    });

                    var field_subsidiaria = form.addField({
                        id: 'custpage_subsidiaria',
                        type: ui.FieldType.SELECT,
                        label: "Subsidiaria",
                        container: 'group_filters'
                    });
                    field_subsidiaria.addSelectOption({
                        value: -1,
                        text: "- Seleccione -"
                    });

                    var field_periodo = form.addField({
                        id: 'custpage_periodo',
                        type: ui.FieldType.SELECT,
                        label: "Periodo",
                        container: 'group_filters'
                    });
                    field_periodo.addSelectOption({
                        value: -1,
                        text: "- Seleccione -"
                    });

                    var field_departamento = form.addField({
                        id: 'custpage_departamento',
                        type: ui.FieldType.SELECT,
                        label: "Departamento",
                        container: 'group_filters'
                    });
                    field_departamento.addSelectOption({
                        value: -1,
                        text: "- Seleccione -"
                    });

                    var field_clase = form.addField({
                        id: 'custpage_clase',
                        type: ui.FieldType.SELECT,
                        label: "Clase",
                        container: 'group_filters'
                    });
                    field_clase.addSelectOption({
                        value: -1,
                        text: "- Seleccione -"
                    });

                    var field_location = form.addField({
                        id: 'custpage_location',
                        type: ui.FieldType.SELECT,
                        label: "Ubicación",
                        container: 'group_filters'
                    });
                    field_location.addSelectOption({
                        value: -1,
                        text: "- Seleccione -"
                    });

                    var field_cuenta = form.addField({
                        id: 'custpage_cuenta',
                        type: ui.FieldType.SELECT,
                        label: "Cuenta Contable",
                        container: 'group_filters'
                    });
                    field_cuenta.addSelectOption({
                        value: -1,
                        text: "- Seleccione -"
                    });

                    var field_estado = form.addField({
                        id: 'custpage_estado',
                        type: ui.FieldType.TEXT,
                        label: "Estado"
                    });
                    field_estado.defaultValue = estado;
                    field_estado.updateDisplayType({
                      displayType: ui.FieldDisplayType.HIDDEN
                    });

                    // Existe otro proceso ejecutando el schedule
                    if (estado == 3) {
                        blnProcesando = true;
                        estado = 2;
                        blnTxtProcesando = 'Existe otro proceso ejecutándose.'
                    }

                    // Busqueda de Valores en el record NF - Partidas presupuestales para llenar los Filtros
                    var searchPartidas = search.create({
                        type: "customrecord_nf_ppto",
                        filters: [],
                        columns: ["custrecord_ns_enlace_nf", "custrecord_nf_subsi", "custrecord_nf_periodoppto", "custrecord_nf_departamento", "custrecord_nf_clase", "custrecord_nf_ubicacion", "custrecord_nf_pptocta"]
                    });
                    var resultPartidas = searchPartidas.run();

                    var arrayPresupuesto = new Array();
                    var arraySubsidiaria = new Array();
                    var arrayPeriodo = new Array();
                    var arrayDepartamento = new Array();
                    var arrayClase = new Array();
                    var arrayLocation = new Array();
                    var arrayCuenta = new Array();

                    resultPartidas.each(function (result) {

                        var idField = result.getValue(resultPartidas.columns[0]);
                        var txtField = result.getText(resultPartidas.columns[0]);
                        if (idField != '' && idField != null && txtField != '' && txtField != null) {
                            var rpta = arrayPresupuesto.indexOf(idField);
                            if (rpta == -1) {
                                arrayPresupuesto.push(idField);
                                field_presupuesto.addSelectOption({
                                    value: idField,
                                    text: txtField
                                });
                            }
                        }

                        var idField = result.getValue(resultPartidas.columns[1]);
                        var txtField = result.getText(resultPartidas.columns[1]);
                        if (idField != '' && idField != null && txtField != '' && txtField != null) {
                            var rpta = arraySubsidiaria.indexOf(idField);
                            if (rpta == -1) {
                                arraySubsidiaria.push(idField);
                                field_subsidiaria.addSelectOption({
                                    value: idField,
                                    text: txtField
                                });
                            }
                        }

                        var idField = result.getValue(resultPartidas.columns[2]);
                        var txtField = result.getText(resultPartidas.columns[2]);
                        if (idField != '' && idField != null && txtField != '' && txtField != null) {
                            var rpta = arrayPeriodo.indexOf(idField);
                            if (rpta == -1) {
                                arrayPeriodo.push(idField);
                                field_periodo.addSelectOption({
                                    value: idField,
                                    text: txtField
                                });
                            }
                        }

                        var idField = result.getValue(resultPartidas.columns[3]);
                        var txtField = result.getText(resultPartidas.columns[3]);
                        if (idField != '' && idField != null && txtField != '' && txtField != null) {
                            var rpta = arrayDepartamento.indexOf(idField);
                            if (rpta == -1) {
                                arrayDepartamento.push(idField);
                                field_departamento.addSelectOption({
                                    value: idField,
                                    text: txtField
                                });
                            }
                        }

                        var idField = result.getValue(resultPartidas.columns[4]);
                        var txtField = result.getText(resultPartidas.columns[4]);
                        if (idField != '' && idField != null && txtField != '' && txtField != null) {
                            var rpta = arrayClase.indexOf(idField);
                            if (rpta == -1) {
                                arrayClase.push(idField);
                                field_clase.addSelectOption({
                                    value: idField,
                                    text: txtField
                                });
                            }
                        }

                        var idField = result.getValue(resultPartidas.columns[5]);
                        var txtField = result.getText(resultPartidas.columns[5]);
                        if (idField != '' && idField != null && txtField != '' && txtField != null) {
                            var rpta = arrayLocation.indexOf(idField);
                            if (rpta == -1) {
                                arrayLocation.push(idField);
                                field_location.addSelectOption({
                                    value: idField,
                                    text: txtField
                                });
                            }
                        }

                        var idField = result.getValue(resultPartidas.columns[6]);
                        var txtField = result.getText(resultPartidas.columns[6]);
                        if (idField != '' && idField != null && txtField != '' && txtField != null) {
                            var rpta = arrayCuenta.indexOf(idField);
                            if (rpta == -1) {
                                arrayCuenta.push(idField);
                                field_cuenta.addSelectOption({
                                    value: idField,
                                    text: txtField
                                });
                            }
                        }

                        return true;
                    }); // Fin llenado de filtros

                    // Estado 0: Inicial
                    // Estado 1: Clic en Boton Filtrar
                    // Estado 2: Clic en Boton Generar
                    // Estado 3: Clic en Boton Generar y schedule corriendo para otro proceso. Se setea a 2 luego de asignarse al campo oculto "Estado"
                    if (estado == 1 || estado == 2) {

                        // Creacion de Sublista
                        var sublist_Partidas = form.addSublist({
                            id: 'sublist_partidas',
                            type: ui.SublistType.STATICLIST,
                            label: 'Partidas Presupuestales'
                        });
                        var fieldSub_presupuesto = sublist_Partidas.addField({
                            id: 'presupuesto',
                            label: 'Presupuesto',
                            type: ui.FieldType.TEXT
                        });
                        var fieldSub_pptoVigente = sublist_Partidas.addField({
                            id: 'ppto_vigente',
                            label: 'Presupuesto Vigente',
                            type: ui.FieldType.TEXT
                        });
                        var fieldSub_subsidiaria = sublist_Partidas.addField({
                            id: 'subsidiaria',
                            label: 'Subsidiaria',
                            type: ui.FieldType.TEXT
                        });
                        var fieldSub_periodo = sublist_Partidas.addField({
                            id: 'periodo',
                            label: 'Periodo',
                            type: ui.FieldType.TEXT
                        });
                        var fieldSub_departamento = sublist_Partidas.addField({
                            id: 'departamento',
                            label: 'Departamento',
                            type: ui.FieldType.TEXT
                        });
                        var fieldSub_clase = sublist_Partidas.addField({
                            id: 'clase',
                            label: 'Clase',
                            type: ui.FieldType.TEXT
                        });
                        var fieldSub_ubicacion = sublist_Partidas.addField({
                            id: 'location',
                            label: 'Ubicación',
                            type: ui.FieldType.TEXT
                        });
                        var fieldSub_cuenta = sublist_Partidas.addField({
                            id: 'cuenta',
                            label: 'Cuenta Contable',
                            type: ui.FieldType.TEXT
                        });
                        var fieldSub_idPartida = sublist_Partidas.addField({
                            id: 'id_partida',
                            label: 'ID Partida',
                            type: ui.FieldType.TEXT
                        });
                        var fieldSub_pptoAsignado = sublist_Partidas.addField({
                            id: 'ppto_asignado',
                            label: 'Presupuesto asignado',
                            type: ui.FieldType.CURRENCY
                        });

                        // Seteo de Filtros mediante Parametros
                        field_pptoVig.defaultValue = filterPptoVigente;
                        field_presupuesto.defaultValue = filterPresupuesto;
                        field_subsidiaria.defaultValue = filterSubsidiaria;
                        field_periodo.defaultValue = filterPeriodo;
                        field_departamento.defaultValue = filterDepartamento;
                        field_clase.defaultValue = filterClase;
                        field_location.defaultValue = filterLocation;
                        field_cuenta.defaultValue = filterCuenta;

                        if (estado == 2) { // Clic Boton Generar

                            // Consultar si el proceso se está ejecutando
                            if (!blnProcesando) {

                                // Consultar si el proceso se está ejecutando
                                var filtros = new Array();
                                filtros[0] = search.createFilter({
                                    name: 'isinactive',
                                    operator: 'is',
                                    values: ['F']
                                });
                                filtros[1] = search.createFilter({
                                    name: 'custrecord_nf_rpt_controlppt_log_estado',
                                    operator: 'is',
                                    values: 'Procesando'
                                });
                                var searchLog = search.create({
                                    type: 'customrecord_nf_rpt_controlppto_log',
                                    columns: ['internalid'],
                                    filters: filtros
                                });

                                var resultaLog = searchLog.run().getRange({
                                    start: 0,
                                    end: 10
                                });

                                if (resultaLog.length != null && resultaLog.length > 0) {
                                    blnProcesando = true;
                                } else {
                                    var fieldSub_pptoComprometido = sublist_Partidas.addField({
                                        id: 'ppto_comprometido',
                                        label: 'Presupuesto Comprometido',
                                        type: ui.FieldType.CURRENCY
                                    });
                                    var fieldSub_pptoEjecutado = sublist_Partidas.addField({
                                        id: 'ppto_ejecutado',
                                        label: 'Presupuesto Ejecutado',
                                        type: ui.FieldType.CURRENCY
                                    });
                                    var fieldSub_pptoDisponible = sublist_Partidas.addField({
                                        id: 'ppto_disponible',
                                        label: 'Presupuesto Disponible',
                                        type: ui.FieldType.CURRENCY
                                    });
                                    var fieldSub_fechaProceso = sublist_Partidas.addField({
                                        id: 'fecha_proceso',
                                        label: 'Fecha de Proceso',
                                        type: ui.FieldType.TEXT
                                    });

                                    // Inicio de Excel
                                    cuerpoExcel = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>';
                                    cuerpoExcel += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
                                    cuerpoExcel += 'xmlns:o="urn:schemas-microsoft-com:office:office" ';
                                    cuerpoExcel += 'xmlns:x="urn:schemas-microsoft-com:office:excel" ';
                                    cuerpoExcel += 'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" ';
                                    cuerpoExcel += 'xmlns:html="http://www.w3.org/TR/REC-html40">';
                                    cuerpoExcel += '<Worksheet ss:Name="Sheet1">';
                                    cuerpoExcel += '<Table><Row>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">NOMBRE</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">PRESUPUESTO VIGENTE</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">SUBSIDIARIA</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">PERIODO CONTABLE</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">CUENTA CONTABLE</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">DEPARTAMENTO</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">CLASE</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">UBICACIÓN</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">ID PARTIDA</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">PRESUPUESTO ASIGNADO</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">PRESUPUESTO COMPROMETIDO</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">PRESUPUESTO EJECUTADO</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">PRESUPUESTO DISPONIBLE</Data></Cell>';
                                    cuerpoExcel += '<Cell><Data ss:Type="String">FECHA DE PROCESO</Data></Cell>';
                                    cuerpoExcel += '</Row>'
                                }

                            }
                        }

                        // Validar restricciones de Rol
                        var restrictionRol = search.lookupFields({
                            type: 'role',
                            id: userObj.role,
                            columns: ['departmentrestriction', 'classrestriction', 'locationrestriction']
                        });
                        var restrictionDepartamento = 'NONE';
                        if (restrictionRol.departmentrestriction[0] != null && restrictionRol.departmentrestriction[0] != '') {
                            restrictionDepartamento = restrictionRol.departmentrestriction[0].value;
                        }
                        var restrictionClase = 'NONE';
                        if (restrictionRol.classrestriction[0] != null && restrictionRol.classrestriction[0] != '') {
                            restrictionClase = restrictionRol.classrestriction[0].value;
                        }
                        var restrictionLocation = 'NONE';
                        if (restrictionRol.locationrestriction[0] != null && restrictionRol.locationrestriction[0] != '') {
                            restrictionLocation = restrictionRol.locationrestriction[0].value;
                        }
                        //log.error("restrictionDepartamento - restrictionClase - restrictionLocation", restrictionDepartamento + ' - ' + restrictionClase + ' - ' + restrictionLocation);

                        // Busqueda NF - Presupuesto Search
                        var searchPpto = search.load({
                            id: 'customsearch_nf_presupuesto'
                        });
                        var resulPpto = searchPpto.run();

                        var j = 0;

                        //log.error("filtros", "filterPresupuesto: " + filterPresupuesto + " - filterPptoVigente: " + filterPptoVigente + " - filterSubsidiaria: " + filterSubsidiaria + " - filterPeriodo: " + filterPeriodo + " - filterCuenta:" + filterCuenta + " - filterDepartamento: " + filterDepartamento + " - filterClase:" + filterClase + " - filterLocation: " + filterLocation);

                        // For Record NF - Presupuesto Search para llenado de Tabla
                        resulPpto.each(function (result) {
                            var nombrePptoAsignado = result.getValue(resulPpto.columns[0]);
                            var partidaAsignado = result.getValue(resulPpto.columns[1]);
                            var pptoVigenteAsignado = result.getValue(resulPpto.columns[12]);
                            var pptoVigenteAsignadoText = '';
                            var subsidiariaAsignado = result.getValue(resulPpto.columns[2]);
                            var periodoAsignado = result.getValue(resulPpto.columns[3]);
                            var ctaContableAsignado = result.getValue(resulPpto.columns[4]);
                            var claseAsignado = result.getValue(resulPpto.columns[5]);
                            var departamentoAsignado = result.getValue(resulPpto.columns[6]);
                            var locationAsignado = result.getValue(resulPpto.columns[7]);
                            var pptoAsignado = result.getValue(resulPpto.columns[8]);

                            if (pptoVigenteAsignado == true) {
                                pptoVigenteAsignado = 'T';
                                pptoVigenteAsignadoText = 'SI';
                            } else {
                                pptoVigenteAsignado = 'F';
                                pptoVigenteAsignadoText = 'NO';
                            }

                            // Validar restricciones de Rol
                            if (restrictionDepartamento != 'NONE') {
                                if (departamentoAsignado != '' && departamentoAsignado != null) {
                                    if (arrayDepartamento.indexOf(departamentoAsignado) == -1) {
                                        return true;
                                    }
                                } else {
                                    return true;
                                }
                            }
                            if (restrictionClase != 'NONE') {
                                if (claseAsignado != '' && claseAsignado != null) {
                                    if (arrayClase.indexOf(claseAsignado) == -1) {
                                        return true;
                                    }
                                } else {
                                    return true;
                                }
                            }
                            if (restrictionLocation != 'NONE') {
                                if (locationAsignado != '' && locationAsignado != null) {
                                    if (arrayLocation.indexOf(locationAsignado) == -1) {
                                        return true;
                                    }
                                } else {
                                    return true;
                                }
                            }

                            //log.error(j, "nombrePptoAsignado:" + nombrePptoAsignado + " - pptoVigenteAsignado: " + pptoVigenteAsignado + " - subsidiariaAsignado: " + subsidiariaAsignado + " - periodoAsignado: " + periodoAsignado + " - ctaContableAsignado: " + ctaContableAsignado + " - claseAsignado: " + claseAsignado + " - departamentoAsignado: " + departamentoAsignado + " - locationAsignado: " + locationAsignado)

                            if (filterPptoVigente == pptoVigenteAsignado && (filterPresupuesto == -1 || filterPresupuesto == nombrePptoAsignado) && (filterSubsidiaria == -1 || filterSubsidiaria == subsidiariaAsignado) && (filterPeriodo == -1 || filterPeriodo == periodoAsignado) && (filterDepartamento == -1 || filterDepartamento == departamentoAsignado) && (filterClase == -1 || filterClase == claseAsignado) && (filterLocation == -1 || filterLocation == locationAsignado) && (filterCuenta == -1 || filterCuenta == ctaContableAsignado)) {

                                cuerpoExcel += '<Row>';

                                cuerpoExcel += '<Cell><Data ss:Type="String">';
                                if (nombrePptoAsignado != '' && nombrePptoAsignado != null) {
                                    sublist_Partidas.setSublistValue({
                                        id: 'presupuesto',
                                        line: j,
                                        value: result.getText(resulPpto.columns[0])
                                    });
                                    cuerpoExcel += result.getText(resulPpto.columns[0]);
                                    cuerpoExcel += '</Data></Cell>';

                                    cuerpoExcel += '<Cell><Data ss:Type="String">';
                                    sublist_Partidas.setSublistValue({
                                        id: 'ppto_vigente',
                                        line: j,
                                        value: pptoVigenteAsignadoText
                                    });
                                    cuerpoExcel += pptoVigenteAsignadoText;
                                }
                                cuerpoExcel += '</Data></Cell>';

                                cuerpoExcel += '<Cell><Data ss:Type="String">';
                                if (subsidiariaAsignado != '' && subsidiariaAsignado != null) {
                                    sublist_Partidas.setSublistValue({
                                        id: 'subsidiaria',
                                        line: j,
                                        value: result.getText(resulPpto.columns[2])
                                    });
                                    cuerpoExcel += result.getText(resulPpto.columns[2]);
                                }
                                cuerpoExcel += '</Data></Cell>';

                                cuerpoExcel += '<Cell><Data ss:Type="String">';
                                if (periodoAsignado != '' && periodoAsignado != null) {
                                    sublist_Partidas.setSublistValue({
                                        id: 'periodo',
                                        line: j,
                                        value: result.getText(resulPpto.columns[3])
                                    });
                                    cuerpoExcel += result.getText(resulPpto.columns[3]);
                                }
                                cuerpoExcel += '</Data></Cell>';

                                cuerpoExcel += '<Cell><Data ss:Type="String">';
                                if (ctaContableAsignado != '' && ctaContableAsignado != null) {
                                    sublist_Partidas.setSublistValue({
                                        id: 'cuenta',
                                        line: j,
                                        value: result.getText(resulPpto.columns[4])
                                    });
                                    cuerpoExcel += result.getText(resulPpto.columns[4]);
                                }
                                cuerpoExcel += '</Data></Cell>';

                                cuerpoExcel += '<Cell><Data ss:Type="String">';
                                if (departamentoAsignado != '' && departamentoAsignado != null) {
                                    sublist_Partidas.setSublistValue({
                                        id: 'departamento',
                                        line: j,
                                        value: result.getText(resulPpto.columns[6])
                                    });
                                    cuerpoExcel += result.getText(resulPpto.columns[6]);
                                }
                                cuerpoExcel += '</Data></Cell>';

                                cuerpoExcel += '<Cell><Data ss:Type="String">';
                                if (claseAsignado != '' && claseAsignado != null) {
                                    sublist_Partidas.setSublistValue({
                                        id: 'clase',
                                        line: j,
                                        value: result.getText(resulPpto.columns[5])
                                    });
                                    cuerpoExcel += result.getText(resulPpto.columns[5]);
                                }
                                cuerpoExcel += '</Data></Cell>';

                                cuerpoExcel += '<Cell><Data ss:Type="String">';
                                if (locationAsignado != '' && locationAsignado != null) {
                                    sublist_Partidas.setSublistValue({
                                        id: 'location',
                                        line: j,
                                        value: result.getText(resulPpto.columns[7])
                                    });
                                    cuerpoExcel += result.getText(resulPpto.columns[7]);
                                }
                                cuerpoExcel += '</Data></Cell>';

                                cuerpoExcel += '<Cell><Data ss:Type="String">';
                                if (partidaAsignado != '' && partidaAsignado != null) {
                                    sublist_Partidas.setSublistValue({
                                        id: 'id_partida',
                                        line: j,
                                        value: partidaAsignado
                                    });
                                    cuerpoExcel += partidaAsignado;
                                }
                                cuerpoExcel += '</Data></Cell>';

                                cuerpoExcel += '<Cell><Data ss:Type="Number">';
                                if (pptoAsignado != '' && pptoAsignado != null) {
                                    sublist_Partidas.setSublistValue({
                                        id: 'ppto_asignado',
                                        line: j,
                                        value: pptoAsignado
                                    });
                                    cuerpoExcel += pptoAsignado;
                                }
                                cuerpoExcel += '</Data></Cell>';

                                if (estado == 2 && !blnProcesando) { // Clic Boton Generar

                                    var pptoComprometido = result.getValue(resulPpto.columns[9]);
                                    var pptoEjecutado = result.getValue(resulPpto.columns[10]);
                                    var pptoDisponible = result.getValue(resulPpto.columns[11]);
                                    var fechaProceso = result.getValue(resulPpto.columns[13]);
                                    fechaGeneracion = fechaProceso;

                                    cuerpoExcel += '<Cell><Data ss:Type="Number">';
                                    if (pptoComprometido != '' && pptoComprometido != null) {
                                        sublist_Partidas.setSublistValue({
                                            id: 'ppto_comprometido',
                                            line: j,
                                            value: pptoComprometido
                                        });
                                        cuerpoExcel += pptoComprometido;
                                    }
                                    cuerpoExcel += '</Data></Cell>';

                                    cuerpoExcel += '<Cell><Data ss:Type="Number">';
                                    if (pptoEjecutado != '' && pptoEjecutado != null) {
                                        sublist_Partidas.setSublistValue({
                                            id: 'ppto_ejecutado',
                                            line: j,
                                            value: pptoEjecutado
                                        });
                                        cuerpoExcel += pptoEjecutado;
                                    }
                                    cuerpoExcel += '</Data></Cell>';

                                    cuerpoExcel += '<Cell><Data ss:Type="Number">';
                                    if (pptoDisponible != '' && pptoDisponible != null) {
                                        sublist_Partidas.setSublistValue({
                                            id: 'ppto_disponible',
                                            line: j,
                                            value: pptoDisponible
                                        });
                                        cuerpoExcel += pptoDisponible;
                                    }
                                    cuerpoExcel += '</Data></Cell>';

                                    cuerpoExcel += '<Cell><Data ss:Type="String">';
                                    if (fechaProceso != '' && fechaProceso != null) {
                                        sublist_Partidas.setSublistValue({
                                            id: 'fecha_proceso',
                                            line: j,
                                            value: fechaProceso
                                        });
                                        cuerpoExcel += fechaProceso;
                                    }
                                    cuerpoExcel += '</Data></Cell>';
                                    cuerpoExcel += '</Row>'
                                }

                                j = j + 1;
                            }
                            return true;
                        });

                        // Si existen registros para los filtros ingresados
                        if (j != 0) {
                            field_pptoVig.updateDisplayType({
                                displayType: ui.FieldDisplayType.DISABLED
                            });
                            field_presupuesto.updateDisplayType({
                                displayType: ui.FieldDisplayType.DISABLED
                            });
                            field_subsidiaria.updateDisplayType({
                                displayType: ui.FieldDisplayType.DISABLED
                            });
                            field_periodo.updateDisplayType({
                                displayType: ui.FieldDisplayType.DISABLED
                            });
                            field_cuenta.updateDisplayType({
                                displayType: ui.FieldDisplayType.DISABLED
                            });
                            field_departamento.updateDisplayType({
                                displayType: ui.FieldDisplayType.DISABLED
                            });
                            field_clase.updateDisplayType({
                                displayType: ui.FieldDisplayType.DISABLED
                            });
                            field_location.updateDisplayType({
                                displayType: ui.FieldDisplayType.DISABLED
                            });

                            if (estado == 1) { // Clic Boton Filtrar
                                form.addSubmitButton({
                                    label: 'Generar'
                                });
                            }

                            if (estado == 2) { // Clic Boton Generar

                                if (!blnProcesando) {

                                    cuerpoExcel += '</Table></Worksheet></Workbook>';
                                    // Generacion de Excel
                                    var baseEncode = encode.convert({
                                        string: cuerpoExcel,
                                        inputEncoding: encode.Encoding.UTF_8,
                                        outputEncoding: encode.Encoding.BASE_64
                                    });
                                    fechaGeneracion = fechaGeneracion.replace(' ', '_').replace(' ', '_');
                                    var fileExcelAux = file.create({
                                        name: 'ReporteControlPresupuestal_' + fechaGeneracion + '.xls',
                                        fileType: file.Type.EXCEL,
                                        contents: baseEncode,
                                        folder: scriptObj.getParameter({
                                            name: 'custscript_nf_filecabinet_rpt_controlppt'
                                        })
                                    });
                                    var fileId = fileExcelAux.save();
                                    var fileExcel = file.load({
                                        id: fileId
                                    });
                                    var host = url.resolveDomain({
                                        hostType: url.HostType.APPLICATION
                                    });
                                    var urlExcel = 'https://' + host + fileExcel.url;

                                    // Boton Descarga Reporte
                                    var field_descargar = form.addField({
                                        id: 'custpage_descargar',
                                        type: ui.FieldType.INLINEHTML,
                                        label: 'Descargar Reporte',
                                    });
                                    field_descargar.defaultValue = "<br><br><a class='btnDescargarExcel' href=" + urlExcel + ">Descargar Reporte</a><br>" +
                                        "<style>" +
                                        ".btnDescargarExcel {height: 28px; border: 1px solid #b2b2b2; border-radius: 3px; padding: 6px 12px; font-size: 14px; font-family: Open Sans, Helvetica, sans-serif; text-decoration-line: none; font-weight:600; color: #333333; background-color: #F0F0F0; cursor: pointer;}" +
                                        ".btnDescargarExcel:hover {background-color: #DFDFDF;}" +
                                        "</style>";
                                } else {
                                    var groupEntityReporte = form.addFieldGroup({
                                        id: 'group_filters_reporte',
                                        label: "Generación de Reporte"
                                    });
                                    var field_estadoText = form.addField({
                                        id: 'custpage_estado_text',
                                        type: ui.FieldType.TEXT,
                                        label: "Estado",
                                        container: 'group_filters_reporte'
                                    });
                                    field_estadoText.defaultValue = blnTxtProcesando;
                                    field_estadoText.updateDisplayType({
                                        displayType: ui.FieldDisplayType.DISABLED
                                    });
                                }
                            }

                            form.addButton({
                                id: 'btnCancelar',
                                label: 'Cancelar',
                                functionName: 'cancelarFiltros'
                            });

                            if (blnProcesando) {
                                form.addSubmitButton({
                                    label: 'Actualizar'
                                });
                            }
                        } else { // Si no existen registros para los filtros ingresados
                            estado = '';
                            form.addSubmitButton({
                                label: 'Filtrar'
                            });
                            form.addButton({
                                id: 'btnCancelar',
                                label: 'Cancelar',
                                functionName: 'cancelarFiltros'
                            });

                            field_estado.defaultValue = '';
                        }

                    } else { // Estado = 0 o Vacio Inicio
                        form.addSubmitButton({
                            label: 'Filtrar'
                        });
                        form.addResetButton({
                            label: 'Cancelar'
                        });
                    }

                    form.clientScriptModulePath = './NF_Client_RptControlPresup.js';
                    context.response.writePage(form);

                } else {

                    var estado = context.request.parameters.custpage_estado;
                    var estadoAux = 2;

                    if (estado == '' || estado == null) { // Boton Filtrar
                        estadoAux = 1;
                    } else { // Boton Generar o Actualizar (estado == 1, 2 o 3)

                        // Busqueda Record "NF - Rpt Control Presupuestal Log"
                        var filtros = new Array();
                        filtros[0] = search.createFilter({
                            name: 'isinactive',
                            operator: 'is',
                            values: ['F']
                        });
                        filtros[1] = search.createFilter({
                            name: 'custrecord_nf_rpt_controlppt_log_estado',
                            operator: 'is',
                            values: 'Procesando'
                        });
                        var searchLog = search.create({
                            type: 'customrecord_nf_rpt_controlppto_log',
                            columns: ['internalid'],
                            filters: filtros
                        });

                        var resultaLog = searchLog.run().getRange({
                            start: 0,
                            end: 10
                        });

                        if (resultaLog.length != null && resultaLog.length > 0) { // Ya existe un proceso
                            if (estado != 2) {
                                estadoAux = 3;
                            }
                        } else { // Agregar Proceso y llamar a Schedule

                            if (estado != 2) {

                                var fecha = new Date();
                                var cadenaFecha = format.parse({
                                    value: fecha,
                                    type: format.Type.DATETIME
                                });

                                var recordLog = record.create({
                                    type: 'customrecord_nf_rpt_controlppto_log',
                                    isDynamic: false
                                });
                                recordLog.setValue({
                                    fieldId: 'custrecord_nf_rpt_controlppt_log_fecha',
                                    value: cadenaFecha
                                });
                                recordLog.setValue({
                                    fieldId: 'custrecord_nf_rpt_controlppt_log_estado',
                                    value: 'Procesando'
                                });
                                recordLog.save({
                                    enableSourcing: true,
                                    ignoreMandatoryFields: true
                                });

                                var pptoVigAux = context.request.parameters.custpage_ppto_vig;
                                var pptoVigAuxNumber = 0;
                                if (pptoVigAux == 'T' || pptoVigAux == true) {
                                    pptoVigAuxNumber = 1;
                                }

                                var scriptTask = task.create({
                                    taskType: task.TaskType.SCHEDULED_SCRIPT,
                                    scriptId: 'customscript_nf_schedule_rpt_controlppto',
                                    deploymentId: 'customdeploy_nf_schedule_rpt_controlppto',
                                    params: {
                                        custscript_nf_rpt_ppto_vigente_schdl: pptoVigAuxNumber,
                                        custscript_nf_rpt_presupuesto_schdl: context.request.parameters.custpage_presupuesto,
                                        custscript_nf_rpt_subsidiaria_schdl: context.request.parameters.custpage_subsidiaria,
                                        custscript_nf_rpt_periodo_schdl: context.request.parameters.custpage_periodo,
                                        custscript_nf_rpt_departamento_schdl: context.request.parameters.custpage_departamento,
                                        custscript_nf_rpt_clase_schdl: context.request.parameters.custpage_clase,
                                        custscriptcustscript_nf_rpt_ubic_schdl: context.request.parameters.custpage_location,
                                        custscript_nf_rpt_cuenta_contable_schdl: context.request.parameters.custpage_cuenta
                                    }
                                });
                                scriptTask.submit();

                            }

                        }
                    }

                    redirect.toSuitelet({
                        scriptId: 'customscript_nf_suitelet_rpt_controlppto',
                        deploymentId: 'customdeploy_nf_suitelet_rpt_controlppto',
                        parameters: {
                            custscript_nf_rpt_ppto_vigente: context.request.parameters.custpage_ppto_vig,
                            custscript_nf_rpt_presupuesto: context.request.parameters.custpage_presupuesto,
                            custscript_nf_rpt_subsidiaria: context.request.parameters.custpage_subsidiaria,
                            custscript_nf_rpt_periodo: context.request.parameters.custpage_periodo,
                            custscript_nf_rpt_departamento: context.request.parameters.custpage_departamento,
                            custscript_nf_rpt_clase: context.request.parameters.custpage_clase,
                            custscript_nf_rpt_ubicacion: context.request.parameters.custpage_location,
                            custscript_nf_rpt_cuenta_contable: context.request.parameters.custpage_cuenta,
                            custscript_nf_rpt_estado: estadoAux
                        }
                    });

                }
            } catch (e) {
                log.error('NS - Error - onRequest', e);
            }
        }

        return {
            onRequest: onRequest
        };


    });