import React, { useEffect, useState } from "react";
import { Alert, Button, Image, StyleSheet, Text, TextInput, View } from "react-native";
// import { TextInput } from "react-native-gesture-handler";
import { supabase } from '../../lib/supabase';

export default function TopicDetails({ route, navigation }: any) {
    
    
    const { topicId } = route.params || {};
    const [title, setTitle] = useState('');
    const [status, setStatus] = useState(0);
    const [imgUrl, setImgUrl] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    
    useEffect(() => {
        // You can fetch topic details here using the topicId from route.params
        async function getTopicData() {
        const { data, error } = 
            // Fetch topic details
            await supabase.
            from('study_topics').
            select('*').
            eq('id', route.params.topicId).
            single();
        
        
        if ( error ) {
            alert('Error fetching topic details: ' + error.message);
        }else{
            setTitle(data.title);
            setStatus(data.status);
            setImgUrl(data.image_url);
        }
        }
        getTopicData(); 
    }, []
    )


    async function editTopic() {

        const { data, error } = await supabase
               .from('study_topics')
               .update({ title: title })
               .eq('id', topicId)

               if ( error ) {
                Alert.alert('Error Updating Topic: ' + error.message)
               }
               else {
                Alert.alert('Topic Updated Successfully!!!')
                setIsEditing(false);
               }
    }
    return(
        <View style={styles.container}> 
        {isEditing ? (
            <TextInput style={styles.input} value={title} onChangeText={setTitle}></TextInput>
        ): 
        (
            <Text style={styles.title}>{title}</Text>
        )}
            {/* <Text style={styles.text}>{topicId}</Text> */}
            {/* <Text style={styles.text}>Title: {title}</Text> */}
            <Text style={styles.statusText}>{status === 1 ? '✅ Completed' : '⏳ Pending'}</Text>

            { imgUrl ? ( 
            <Image source={{ uri: imgUrl }} style={styles.image} />
            ) : null}
            <Button 
                title={ isEditing ? "Save" : "Edit" }
                onPress={ isEditing ? editTopic : ()=> setIsEditing(true) }
                color={ isEditing ? "#10B981" : "#2196F3" }
                // style={{ marginBottom: 20 }}
            />
            <Button title="Go Back" onPress={() => navigation.goBack()}
            color={'purple'} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    },
  title: {
    fontSize: 34,
    fontWeight: 'bold',
    marginBottom: 40,
  },
  text: {
    fontSize: 18,
    color: 'gray',
    marginBottom: 20,
  },
    statusText: {
        fontSize: 20,
        marginBottom: 20,
        fontWeight: 'bold',
        color: '#000',
    },
    image: {
        width: 250,
        height: 250,
        borderRadius: 50,
        marginVertical: 30,
    },
    btn: {
        marginTop: 20,
        fontSize: 18,
        padding: 20,
    },
    input: {
        height: 50,
        borderColor: 'gray',
        borderWidth: 1,
        width: '60%',
        paddingHorizontal: 10,
        marginBottom: 20,
        fontSize: 20,
        borderRadius: 10,
    }
});
