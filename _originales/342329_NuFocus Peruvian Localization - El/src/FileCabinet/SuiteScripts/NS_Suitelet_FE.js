/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope public
 */
define(["N/record","N/https","N/file", "N/email", "N/encode", "N/search", "N/format", "N/config"],
    function(record,https,file,email,encode,search,format,config) {
        function onRequest(context) {
           try{
             try{
               var rec = record.load({
             "type": record.Type.INVOICE,
              "id": context.request.parameters.rec_Id
          });
             }catch(e){
               var rec = record.load({
             "type": record.Type.CREDIT_MEMO,
              "id": context.request.parameters.rec_Id
          });
             }
            
             
            var ticket=rec.getValue('custbody_ns_fe_ticket_id');
              var serie=rec.getText('custbody_ns_series_cxc');
              var preimpreso=rec.getValue('custbody_ns_num_correlativo');
          var URL='https://ose-gw1.efact.pe:443/api-efact-ose/oauth/token';
          var jsonVar="username=20506241881&password=665188115e9520c05dd6d1c9d2cfd0fba9175361247f91d3a4a4456b7326b14b&grant_type=password";
                       
          var myrequest = {};
              myrequest.url = URL;
              myrequest.body =jsonVar;                 
              myrequest.headers = { 'Content-Type': 'application/x-www-form-urlencoded','Authorization':'Basic Y2xpZW50OnNlY3JldA==','Accept': 'application/json'};
              myrequest.method = https.Method.POST;
                          
          var myresponse = https.request(myrequest);
         
          var myresp=myresponse.body;
          var data2=myresp.indexOf('","token_type"');
          var token = myresp.substring(17,data2);

          var URL2='https://ose-gw1.efact.pe:443/api-efact-ose/v1/pdf/'+ticket;
         
                         
          var myrequest2 = {};
              myrequest2.url = URL2;              
              myrequest2.headers = { 'Authorization':'Bearer '+token,'Accept': 'application/json'};
              myrequest2.method = https.Method.GET;
                          
          var myresponse2 = https.request(myrequest2);
            var PDFBase64=myresponse2.body;
            log.error('entro',PDFBase64);
             var nameFile = serie+'-'+preimpreso;
                   
                    var PDFFiles = file.create({
                                    name    : nameFile+'.pdf',
                                    fileType: file.Type.PDF,
                                    contents: PDFBase64,
                                    folder: 217
                                });

                    var PDFFile=PDFFiles.save();
						log.error('PDF2',PDFFile);
             //xml
             var URL3='https://ose-gw1.efact.pe:443/api-efact-ose/v1/xml/'+ticket;
         
                         
          var myrequest3 = {};
              myrequest3.url = URL3;
              myrequest3.headers = { 'Authorization':'Bearer '+token,'Accept': 'application/json'};
              myrequest3.method = https.Method.GET;
                          
          var myresponse3 = https.request(myrequest3);
            var XML64=myresponse3.body;
            log.error('entro',XML64);
             var namexml = 'testpdf.xml';
                   var  XML = encode.convert({
                        string: XML64,
                        inputEncoding: encode.Encoding.BASE_64,
                        outputEncoding: encode.Encoding.UTF_8
                    });
log.error('PDF1',XML);
                    var XMLFILE = file.create({
                                    name    : nameFile+'.xml',
                                    fileType: file.Type.XMLDOC,
                                    contents: XML,
                                    folder: 217
                                });

                    var XMLFILEID=XMLFILE.save();
						log.error('PDF2',XMLFILEID);
              rec.setValue('custbody_ns_pdf_fe',PDFFile);
              rec.setValue('custbody_ns_xml_fe',XMLFILEID);
              rec.save();
          }catch(e){
            log.error('error',e.message);
          }
        }

        return {
            onRequest: onRequest
        };
    });